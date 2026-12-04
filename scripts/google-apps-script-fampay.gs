/**
 * Mockingbird FamPay / UPI Payment Auto-Verifier for Google Apps Script
 * ----------------------------------------------------------------------
 * Run this script inside Google Apps Script logged in as:
 *   harshit0616t@gmail.com
 *
 * Credits & Support: Lumination Spectre (subbyshoot@gmail.com)
 *
 * SETUP:
 * 1. Go to https://script.google.com while signed into harshit0616t@gmail.com
 * 2. Create a New Project -> paste this entire file into Code.gs.
 * 3. Open Project Settings -> Script Properties and add:
 *      - MOCKINGBIRD_URL = https://mocking-bird-ivory.vercel.app
 *        (update if you attach a custom domain or another available .vercel.app alias)
 *      - WEBHOOK_SECRET  = <exact same WEBHOOK_SECRET configured in Vercel>
 *      - MIN_PRICE_INR   = 99
 * 4. Run `installFiveMinuteTrigger()` once from the editor toolbar to authorize
 *    Gmail + UrlFetch permissions and start polling every 5 minutes.
 * 5. Optional: run `dryRunLatestUnread()` to inspect regex parsing without mutating Gmail or DB.
 */

var DEFAULT_CONFIG = {
  MOCKINGBIRD_URL: 'https://mocking-bird-ivory.vercel.app',
  MIN_PRICE_INR: 99,
  EXPECTED_GMAIL: 'harshit0616t@gmail.com',
  SEARCH_QUERY: 'is:unread newer_than:2d (FamPay OR FamApp OR FamX OR UPI OR "dvlprharshit@fam" OR "received" OR "credited")',
  VERIFIED_LABEL: 'Mockingbird/Verified',
  BELOW_MIN_LABEL: 'Mockingbird/BelowMin99',
};

function getConfig_() {
  var props = PropertiesService.getScriptProperties();
  var baseUrl = (props.getProperty('MOCKINGBIRD_URL') || DEFAULT_CONFIG.MOCKINGBIRD_URL)
    .trim()
    .replace(/\/+$/, '');
  var webhookSecret = (props.getProperty('WEBHOOK_SECRET') || '').trim();
  var minPrice = Math.max(
    DEFAULT_CONFIG.MIN_PRICE_INR,
    Number(props.getProperty('MIN_PRICE_INR') || DEFAULT_CONFIG.MIN_PRICE_INR)
  );

  return {
    baseUrl: baseUrl,
    endpoint: baseUrl + '/api/confirm-payment',
    webhookSecret: webhookSecret,
    minPrice: minPrice,
  };
}

/**
 * Installs a time-driven trigger running processPaymentEmails every 5 minutes.
 * Safe to run multiple times (clears duplicate triggers for processPaymentEmails).
 */
function installFiveMinuteTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'processPaymentEmails') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }

  ScriptApp.newTrigger('processPaymentEmails')
    .timeBased()
    .everyMinutes(5)
    .create();

  Logger.log('Installed 5-minute trigger for processPaymentEmails.');
}

/**
 * Main polling job: finds unread payment notification emails in Gmail,
 * extracts INR amount (>= 99) and 12-digit UTR, and calls /api/confirm-payment.
 */
function processPaymentEmails() {
  var cfg = getConfig_();
  if (!cfg.webhookSecret) {
    throw new Error('WEBHOOK_SECRET is missing in Project Settings -> Script Properties.');
  }

  var activeEmail = Session.getActiveUser().getEmail();
  if (activeEmail && activeEmail.toLowerCase() !== DEFAULT_CONFIG.EXPECTED_GMAIL) {
    Logger.log('Warning: Script running under %s instead of %s', activeEmail, DEFAULT_CONFIG.EXPECTED_GMAIL);
  }

  var verifiedLabel = getOrCreateLabel_(DEFAULT_CONFIG.VERIFIED_LABEL);
  var belowMinLabel = getOrCreateLabel_(DEFAULT_CONFIG.BELOW_MIN_LABEL);

  var threads = GmailApp.search(DEFAULT_CONFIG.SEARCH_QUERY, 0, 25);
  if (!threads.length) return;

  for (var t = 0; t < threads.length; t++) {
    var thread = threads[t];
    var messages = thread.getMessages();

    for (var m = 0; m < messages.length; m++) {
      var msg = messages[m];
      if (!msg.isUnread()) continue;

      var parsed = parseMessageWithFallback_(msg);
      if (!parsed) continue;

      if (parsed.amount < cfg.minPrice) {
        Logger.log(
          'Skipping UTR %s: amount INR %s is below minimum paygate INR %s',
          parsed.utr,
          parsed.amount,
          cfg.minPrice
        );
        thread.addLabel(belowMinLabel);
        msg.markRead();
        continue;
      }

      var result = postConfirmPayment_(cfg.endpoint, cfg.webhookSecret, parsed.utr, parsed.amount);
      if (result.status === 200) {
        Logger.log('Unlocked account for UTR %s (INR %s): %s', parsed.utr, parsed.amount, result.body);
        thread.addLabel(verifiedLabel);
        msg.markRead();
      } else if (result.status === 404) {
        // Student may have paid on UPI before submitting their 12-digit UTR on /unlock.
        // Keep unread so the next 5-minute tick retries automatically.
        Logger.log('Pending UTR %s (INR %s): user has not submitted UTR yet (HTTP 404). Will retry.', parsed.utr, parsed.amount);
      } else if (result.status === 400) {
        Logger.log('Rejected payment for UTR %s (INR %s): %s', parsed.utr, parsed.amount, result.body);
        thread.addLabel(belowMinLabel);
        msg.markRead();
      } else {
        Logger.log('Webhook error HTTP %s for UTR %s: %s', result.status, parsed.utr, result.body);
      }
    }
  }
}

/**
 * Dry-run parser against unread threads (read-only, does not hit webhook or mark read).
 */
function dryRunLatestUnread() {
  var cfg = getConfig_();
  var threads = GmailApp.search(DEFAULT_CONFIG.SEARCH_QUERY, 0, 10);
  Logger.log('Found %s matching unread thread(s). Target endpoint: %s | Min INR: %s', threads.length, cfg.endpoint, cfg.minPrice);

  for (var t = 0; t < threads.length; t++) {
    var msgs = threads[t].getMessages();
    for (var m = 0; m < msgs.length; m++) {
      if (!msgs[m].isUnread()) continue;
      var parsed = parseMessageWithFallback_(msgs[m]);
      Logger.log('Subject: %s | Parsed: %s', msgs[m].getSubject(), JSON.stringify(parsed));
    }
  }
}

function parseMessageWithFallback_(msg) {
  var subject = msg.getSubject() || '';
  var plainBody = msg.getPlainBody() || '';
  var parsed = parsePaymentEmail_(subject, plainBody);
  if (parsed) return parsed;

  if (typeof msg.getBody === 'function') {
    var htmlBody = msg.getBody() || '';
    var stripped = htmlBody
      .replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ');
    return parsePaymentEmail_(subject, stripped);
  }
  return null;
}

function parsePaymentEmail_(subject, body) {
  var fullText = ((subject || '') + '\n' + (body || '')).replace(/\u00a0/g, ' ');

  // Skip clear outgoing payment alerts unless receipt keywords are also present
  if (/\b(you paid|payment sent|debited from your)\b/i.test(fullText) &&
      !/\b(received|credited)\b/i.test(fullText)) {
    return null;
  }

  var utr = extractUtr_(fullText);
  var amount = extractAmountInr_(fullText);
  if (!utr || amount === null) return null;

  return { utr: utr, amount: amount };
}

function extractUtr_(text) {
  var labeledMatch = text.match(
    /(?:UTR(?:\s*No\.?)?|(?:UPI|Txn|Transaction)\s*(?:Ref(?:erence)?|ID|No\.?)|Ref(?:erence)?\s*(?:No\.?|Number|ID)|RRN)\s*[:#\-]?\s*(\d{12})\b/i
  );
  if (labeledMatch && labeledMatch[1]) {
    return labeledMatch[1];
  }

  // Fallback: match standalone 12-digit numbers not prefixed with '+' or '91-' (phone format)
  var fallbackMatches = text.match(/(?:^|[^\d+\-])(\d{12})(?!\d)/g);
  if (fallbackMatches) {
    for (var i = 0; i < fallbackMatches.length; i++) {
      var digits = fallbackMatches[i].replace(/\D/g, '');
      if (digits.length === 12) return digits;
    }
  }

  return null;
}

function extractAmountInr_(text) {
  var prioritized = text.match(
    /(?:received|credited|amount|payment(?:\s+of)?)\s*(?:of\s*)?(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  if (prioritized && prioritized[1]) {
    var val = Number(prioritized[1].replace(/,/g, ''));
    return isFinite(val) && val > 0 ? val : null;
  }

  var generic = text.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (generic && generic[1]) {
    var val2 = Number(generic[1].replace(/,/g, ''));
    return isFinite(val2) && val2 > 0 ? val2 : null;
  }

  return null;
}

function postConfirmPayment_(endpoint, secret, utr, amount) {
  var res = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: 'Bearer ' + secret,
    },
    payload: JSON.stringify({
      utr: utr,
      amount: amount,
    }),
    muteHttpExceptions: true,
  });

  return {
    status: res.getResponseCode(),
    body: res.getContentText(),
  };
}

function getOrCreateLabel_(name) {
  return GmailApp.getUserLabelByName(name) || GmailApp.createLabel(name);
}
