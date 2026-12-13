/**
 * ============================================================================
 * Bushcamp 2026 — Google Sheets Registration Backend (Google Apps Script)
 * ============================================================================
 *
 * SETUP INSTRUCTIONS (takes ~2 minutes):
 * 1. Create a new Google Sheet (e.g. "Bushcamp 2026 Registrations").
 * 2. In the menu bar, click: Extensions -> Apps Script.
 * 3. Delete any starter code in Code.gs and paste this ENTIRE file.
 * 4. Click Save (Ctrl+S), then click "Deploy" -> "New deployment" (top right).
 * 5. Click the gear icon next to "Select type" -> choose "Web app".
 * 6. Set:
 *      - Description: Bushcamp 2026 Registration Webhook
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 7. Click "Deploy" (authorize access when prompted) and copy the "Web app URL"
 *    (it ends with /exec).
 * 8. Open js/main.js in your website project and paste that URL into:
 *      const GOOGLE_SHEETS_WEBAPP_URL = "https://script.google.com/macros/s/.../exec";
 *
 * Tabs ("Campers" and "Volunteers") and column headers are created automatically
 * on the first submission!
 * ============================================================================
 */

var CAMPER_HEADERS = [
  "Submitted At",
  "Surname",
  "First Name",
  "Gender",
  "Age Group",
  "Phone Number",
  "WhatsApp Number",
  "Email Address",
  "Residential Address",
  "State of Residence",
  "Church Membership",
  "Attended Bushcamp Before?",
  "Arranged Transport (Abak Circus)",
  "How They Heard",
  "Camp Expectations",
  "Additional Notes",
  "Emergency Contact Name",
  "Emergency Relationship",
  "Emergency Phone",
  "Emergency Alt Phone",
  "Medical Conditions & Medications",
  "Allergies & Dietary Restrictions",
  "Mobility / Special Assistance",
  "Accuracy & Rules Consent",
  "Emergency Medical Consent",
  "Media / Photo Consent",
  "Under-18 Guardian Consent",
  "Parent / Guardian Details",
  "Digital Signature"
];

var VOLUNTEER_HEADERS = [
  "Submitted At",
  "Surname",
  "First Name",
  "Gender",
  "Age Group",
  "Phone Number",
  "WhatsApp Number",
  "Email Address",
  "Preferred Role 1",
  "Preferred Role 2",
  "Experience Summary",
  "Additional Skills",
  "Accuracy & Rules Consent",
  "Emergency Medical Consent",
  "Media / Photo Consent",
  "Under-18 Guardian Consent",
  "Parent / Guardian Details",
  "Digital Signature"
];

/**
 * Prevents Google Sheets from stripping leading 0s (e.g. 0803...) or
 * interpreting +234... as a broken math formula.
 */
function safePhone(val) {
  var s = String(val || "").trim();
  if (!s) return "";
  return /^[+0=]/.test(s) ? "'" + s : s;
}

/**
 * Prevents formula injection on free-text cells starting with =, +, -, @
 */
function safeText(val) {
  var s = String(val == null ? "" : val).trim();
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function getOrCreateSheet(ss, sheetName, headers) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#2D1E54");
    headerRange.setFontColor("#FDFBF7");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("Empty request body");
    }

    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var timestamp = data.submittedAt || new Date().toISOString();

    if (data.regType === "volunteer") {
      var roles = Array.isArray(data.roles) ? data.roles : [];
      var volSheet = getOrCreateSheet(ss, "Volunteers", VOLUNTEER_HEADERS);
      volSheet.appendRow([
        timestamp,
        safeText(data.surname),
        safeText(data.firstName),
        safeText(data.gender),
        safeText(data.ageGroup),
        safePhone(data.phone),
        safePhone(data.whatsapp),
        safeText(data.email),
        safeText(roles[0] || ""),
        safeText(roles[1] || ""),
        safeText(data.experience),
        safeText(data.skills),
        safeText(data.consentAccuracyRules),
        safeText(data.consentMedical),
        safeText(data.consentMedia),
        safeText(data.consentGuardian),
        safeText(data.guardianDetails),
        safeText(data.signature)
      ]);
    } else {
      var camperSheet = getOrCreateSheet(ss, "Campers", CAMPER_HEADERS);
      camperSheet.appendRow([
        timestamp,
        safeText(data.surname),
        safeText(data.firstName),
        safeText(data.gender),
        safeText(data.ageGroup),
        safePhone(data.phone),
        safePhone(data.whatsapp),
        safeText(data.email),
        safeText(data.address),
        safeText(data.state),
        safeText(data.membershipStatus),
        safeText(data.attendedBefore),
        safeText(data.campTransport),
        safeText(data.referralSource),
        safeText(data.expectations),
        safeText(data.additionalInfo),
        safeText(data.emergencyName),
        safeText(data.emergencyRelation),
        safePhone(data.emergencyPhone),
        safePhone(data.emergencyAltPhone),
        safeText(data.medicalConditions),
        safeText(data.allergiesDiet),
        safeText(data.specialAssistance),
        safeText(data.consentAccuracyRules),
        safeText(data.consentMedical),
        safeText(data.consentMedia),
        safeText(data.consentGuardian),
        safeText(data.guardianDetails),
        safeText(data.signature)
      ]);
    }

    return ContentService
      .createTextOutput(JSON.stringify({ status: "ok" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ status: "ok", service: "Bushcamp 2026 Registration Webhook" }))
    .setMimeType(ContentService.MimeType.JSON);
}
