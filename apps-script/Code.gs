var SHOPY_COLUMNS = [
  "dossier_id","date_reception","nom_client","entreprise","telephone","email","ville","pays",
  "type_client","secteur","description_activite","types_biens","zones_activite","nombre_biens",
  "objectifs","fonctionnalites","offre_id","offre_nom","total_verifie","acompte_indicatif",
  "solde_indicatif","observations","statut","version_conditions","date_acceptation",
  "nom_acceptant","request_id","notification_email_statut"
];

var HISTORY_COLUMNS = [
  "dossier_id","date_action","action","ancien_statut","nouveau_statut","commentaire_admin"
];

var SHOPY_CONTRACT_VERSION = "SHOPY-CONDITIONS-2026-12";

function setupSHOPY() {
  var spreadsheetId = PropertiesService.getScriptProperties().getProperty("SHOPY_SPREADSHEET_ID");
  if (!spreadsheetId) {
    console.error("SHOPY_SPREADSHEET_ID n'est pas configure.");
    throw new Error("Configurer SHOPY_SPREADSHEET_ID dans les proprietes du script.");
  }

  var spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  console.log("SHOPY_CRM cible : " + spreadsheet.getName());
  console.log("URL du classeur cible : " + spreadsheet.getUrl());
  console.log("ID utilise : " + spreadsheetId);

  ["Demandes","Historique","Configuration"].forEach(function (name) {
    if (!spreadsheet.getSheetByName(name)) spreadsheet.insertSheet(name);
  });

  ensureHeaders(spreadsheet.getSheetByName("Demandes"), SHOPY_COLUMNS);
  ensureHeaders(spreadsheet.getSheetByName("Historique"), HISTORY_COLUMNS);
  ensureHeaders(spreadsheet.getSheetByName("Configuration"), [
    "cle","valeur","description"
  ]);

  var configSheet = spreadsheet.getSheetByName("Configuration");
  if (configSheet.getLastRow() === 1) {
    configSheet.getRange("A2:C3").setValues([
      ["contract_version","SHOPY-CONDITIONS-2026-12","Version active des conditions"],
      ["admin_email","","Adresse de notification"]
    ]);
  }

  console.log("Onglets presents : " +
    spreadsheet.getSheets().map(function (sheet) { return sheet.getName(); }).join(", "));
  return {
    workbookName: spreadsheet.getName(),
    workbookUrl: spreadsheet.getUrl(),
    sheets: spreadsheet.getSheets().map(function (sheet) { return sheet.getName(); })
  };
}

function doGet() {
  return HtmlService.createHtmlOutput(
    "<!doctype html><html><body><p>Method Not Allowed</p></body></html>"
  ).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function ensureHeaders(sheet, headers) {
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.setFrozenRows(1);
}

function doPost(event) {
  var payload;
  try {
    if (event && event.postData && event.postData.contents &&
        event.postData.contents.length > 100000) {
      return submissionResponse({ success: false, code: "REQUEST_TOO_LARGE", message: "Requete trop volumineuse." }, "");
    }
    payload = parsePayload(event);
  } catch (error) {
    return submissionResponse({ success: false, code: "INVALID_REQUEST", message: "Requete invalide." }, "");
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (error) {
    return submissionResponse({ success: false, code: "BACKEND_BUSY", message: "Veuillez reessayer." }, payload.requestId);
  }

  try {
    var validation = validatePayload(payload);
    if (!validation.valid) {
      return submissionResponse({ success: false, code: "VALIDATION_ERROR", message: validation.message }, payload.requestId);
    }

    var spreadsheetId = PropertiesService.getScriptProperties().getProperty("SHOPY_SPREADSHEET_ID");
    if (!spreadsheetId) {
      return submissionResponse({ success: false, code: "BACKEND_NOT_CONFIGURED", message: "Le stockage n'est pas configure." }, payload.requestId);
    }

    var spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    var requests = spreadsheet.getSheetByName("Demandes");
    var existing = findRequest(requests, payload.requestId);
    if (existing) {
      return submissionResponse({
        success: true,
        duplicate: true,
        dossierId: existing.dossierId,
        message: "Cette demande a deja ete enregistree."
      }, payload.requestId);
    }

    var dossierId = generateDossierId(spreadsheet);
    var totals = calculateTotals(payload.offerId, payload.options || []);
    if (!totals.valid) {
      return submissionResponse({ success: false, code: "INVALID_OFFER", message: "Offre ou option inconnue." }, payload.requestId);
    }

    var now = new Date();
    var notificationStatus = "non_envoyee";
    appendRequest(requests, dossierId, now, payload, totals);

    try {
      sendNotificationEmail(dossierId, payload, totals);
      notificationStatus = "envoyee";
    } catch (error) {
      notificationStatus = "echec: " + sanitizeNotificationError(error);
    }
    updateNotificationStatus(requests, dossierId, notificationStatus);
    appendHistory(spreadsheet, dossierId, now);

    return submissionResponse({
      success: true,
      duplicate: false,
      dossierId: dossierId,
      notificationStatus: notificationStatus,
      message: "Demande enregistree."
    }, payload.requestId);
  } catch (error) {
    return submissionResponse({ success: false, code: "BACKEND_ERROR", message: "Erreur interne du traitement." }, payload.requestId);
  } finally {
    lock.releaseLock();
  }
}

function parsePayload(event) {
  var raw = event && event.postData ? event.postData.contents : "";
  var payload;
  try {
    payload = JSON.parse(raw);
  } catch (error) {
    payload = {};
  }
  if (event && event.parameter && event.parameter.payload) {
    payload = JSON.parse(event.parameter.payload);
  }
  if (!payload || typeof payload !== "object") throw new Error("Invalid payload");
  return payload;
}

function validatePayload(payload) {
  var textRules = [
    ["fullName", 120, true],
    ["phone", 30, true],
    ["city", 100, true],
    ["activityDescription", 2000, true],
    ["country", 100, true],
    ["company", 200, false],
    ["email", 254, false],
    ["domainAddress", 500, false],
    ["observations", 2000, false],
    ["finalObservations", 2000, false],
    ["zones", 300, true],
    ["propertyCount", 20, true],
    ["existingDomain", 10, true],
    ["hasLogo", 10, true],
    ["hasPhotos", 10, true],
    ["clientType", 100, true],
    ["acceptingName", 120, true],
    ["contractVersion", 100, true]
  ];

  for (var i = 0; i < textRules.length; i++) {
    var rule = textRules[i];
    var value = payload[rule[0]];
    if (rule[2] && (!value || String(value).trim() === "")) {
      return { valid: false, message: "Un champ obligatoire est manquant." };
    }
    if (value !== undefined && String(value).length > rule[1]) {
      return { valid: false, message: "Une valeur est trop longue." };
    }
  }

  if (!/^[+]?[0-9\s().-]{7,22}$/.test(String(payload.phone))) {
    return { valid: false, message: "Numero de telephone invalide." };
  }
  if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(payload.email))) {
    return { valid: false, message: "Adresse email invalide." };
  }
  if (!payload.requestId || String(payload.requestId).length > 100) {
    return { valid: false, message: "Identifiant de requete invalide." };
  }
  if (payload.readConditions !== true || payload.submitRequest !== true) {
    return { valid: false, message: "Les acceptations sont obligatoires." };
  }
  if (!/^(oui|non)$/i.test(String(payload.existingDomain))) {
    return { valid: false, message: "Valeur du domaine invalide." };
  }
  if (!/^(oui|non)$/i.test(String(payload.hasLogo)) || !/^(oui|non)$/i.test(String(payload.hasPhotos))) {
    return { valid: false, message: "Une reponse Oui / Non est invalide." };
  }
  if (!/^\d{1,10}$/.test(String(payload.propertyCount))) {
    return { valid: false, message: "Nombre de biens invalide." };
  }
  if (!["Vendeur independant","Agence immobiliere","Autre"].includes(String(payload.clientType))) {
    return { valid: false, message: "Type de client invalide." };
  }
  if (String(payload.contractVersion) !== SHOPY_CONTRACT_VERSION) {
    return { valid: false, message: "Version des conditions invalide." };
  }
  if (!/^[a-z]+$/.test(String(payload.offerId))) {
    return { valid: false, message: "Offre invalide." };
  }
  if (payload.propertyTypes !== undefined && !Array.isArray(payload.propertyTypes)) {
    return { valid: false, message: "Types de biens invalides." };
  }
  if (Array.isArray(payload.propertyTypes) && payload.propertyTypes.length > 20) {
    return { valid: false, message: "Types de biens invalides." };
  }
  if (payload.objectives !== undefined && !Array.isArray(payload.objectives)) {
    return { valid: false, message: "Objectifs invalides." };
  }
  if (Array.isArray(payload.objectives) && payload.objectives.length > 30) {
    return { valid: false, message: "Objectifs invalides." };
  }
  if (payload.options !== undefined && !Array.isArray(payload.options)) {
    return { valid: false, message: "Options invalides." };
  }
  if (Array.isArray(payload.options) && payload.options.length > 20) {
    return { valid: false, message: "Options invalides." };
  }
  if (!isSubmissionWithinLimit(payload)) {
    return { valid: false, message: "Trop de tentatives. Veuillez patienter avant une nouvelle demande." };
  }
  return { valid: true };
}

function isSubmissionWithinLimit(payload) {
  var source = String(payload.phone || "").replace(/\D/g, "");
  if (!source) return false;
  var digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    source + "|" + String(payload.fullName || "")
  );
  var key = "shopy_rate_" + digest.map(function (part) {
    return ("0" + (part & 0xff).toString(16)).slice(-2);
  }).join("").substring(0, 32);
  var cache = CacheService.getScriptCache();
  var count = Number(cache.get(key) || "0");
  if (count >= 5) return false;
  cache.put(key, String(count + 1), 3600);
  return true;
}

function calculateTotals(offerId, optionIds) {
  var offers = {
    essentielle: { name: "Essentielle", price: 1500000 },
    professionnelle: { name: "Professionnelle", price: 2500000 },
    premium: { name: "Premium", price: 5000000 }
  };
  var options = {
    domain: 250000,
    email: 150000,
    admin: 750000,
    training: 300000,
    maintenance: 500000
  };

  if (!offers[offerId]) return { valid: false };
  var optionTotal = 0;
  var allowed = [];
  for (var i = 0; i < (optionIds || []).length; i++) {
    var id = String(optionIds[i]);
    if (options[id] === undefined) return { valid: false };
    allowed.push(id);
    optionTotal += options[id];
  }

  var total = offers[offerId].price + optionTotal;
  var deposit = Math.round(total * 0.5);
  return {
    valid: true,
    offerName: offers[offerId].name,
    total: total,
    deposit: deposit,
    balance: total - deposit,
    optionIds: allowed
  };
}

function generateDossierId(spreadsheet) {
  var year = new Date().getFullYear();
  var sheet = spreadsheet.getSheetByName("Demandes");
  var values = sheet.getRange(2, 1, Math.max(1, sheet.getLastRow() - 1), 1).getValues();
  var max = 0;
  values.forEach(function (row) {
    var match = /^SH-(\d{4})-(\d{4})$/.exec(String(row[0]));
    if (match && Number(match[1]) === year) max = Math.max(max, Number(match[2]));
  });
  return "SH-" + year + "-" + String(max + 1).padStart(4, "0");
}

function findRequest(sheet, requestId) {
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var requestIndex = headers.indexOf("request_id");
  var idIndex = headers.indexOf("dossier_id");
  if (requestIndex < 0 || idIndex < 0) return null;
  var values = sheet.getRange(2, 1, Math.max(1, sheet.getLastRow() - 1), sheet.getLastColumn()).getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][requestIndex]) === String(requestId)) {
      return { dossierId: values[i][idIndex] };
    }
  }
  return null;
}

function appendRequest(sheet, dossierId, now, payload, totals) {
  var row = SHOPY_COLUMNS.map(function (column) {
    switch (column) {
      case "dossier_id": return dossierId;
      case "date_reception": return now;
      case "nom_client": return sanitizeSheetValue(payload.fullName);
      case "entreprise": return sanitizeSheetValue(payload.company);
      case "telephone": return sanitizeSheetValue(payload.phone);
      case "email": return sanitizeSheetValue(payload.email);
      case "ville": return sanitizeSheetValue(payload.city);
      case "pays": return sanitizeSheetValue(payload.country);
      case "type_client": return sanitizeSheetValue(payload.clientType);
      case "secteur": return "Immobilier";
      case "description_activite": return sanitizeSheetValue(payload.activityDescription);
      case "types_biens": return sanitizeSheetValue(arrayText(payload.propertyTypes));
      case "zones_activite": return sanitizeSheetValue(payload.zones);
      case "nombre_biens": return sanitizeSheetValue(payload.propertyCount);
      case "objectifs": return sanitizeSheetValue(arrayText(payload.objectives));
      case "fonctionnalites": return sanitizeSheetValue(arrayText(payload.options));
      case "offre_id": return sanitizeSheetValue(payload.offerId);
      case "offre_nom": return sanitizeSheetValue(totals.offerName);
      case "total_verifie": return totals.total;
      case "acompte_indicatif": return totals.deposit;
      case "solde_indicatif": return totals.balance;
      case "observations": return sanitizeSheetValue(payload.observations || payload.finalObservations);
      case "statut": return "Nouveau prospect";
      case "version_conditions": return sanitizeSheetValue(payload.contractVersion);
      case "date_acceptation": return now;
      case "nom_acceptant": return sanitizeSheetValue(payload.acceptingName);
      case "request_id": return sanitizeSheetValue(payload.requestId);
      case "notification_email_statut": return "en_cours";
      default: return "";
    }
  });
  sheet.appendRow(row);
}

function updateNotificationStatus(sheet, dossierId, status) {
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var dossierIndex = headers.indexOf("dossier_id");
  var statusIndex = headers.indexOf("notification_email_statut");
  var values = sheet.getRange(2, 1, Math.max(1, sheet.getLastRow() - 1), sheet.getLastColumn()).getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][dossierIndex]) === dossierId) {
      sheet.getRange(i + 2, statusIndex + 1).setValue(status);
      return;
    }
  }
}

function appendHistory(spreadsheet, dossierId, now) {
  var sheet = spreadsheet.getSheetByName("Historique");
  ensureHeaders(sheet, HISTORY_COLUMNS);
  sheet.appendRow([dossierId, now, "Demande creee", "", "Nouveau prospect", "Creation automatique"]);
}

function sendNotificationEmail(dossierId, payload, totals) {
  var properties = PropertiesService.getScriptProperties();
  var adminEmail = String(properties.getProperty("SHOPY_ADMIN_EMAIL") || "").trim();
  if (!adminEmail) throw new Error("Admin email missing");

  var subject = "SHOPY - Nouvelle demande " + dossierId;
  var body = [
    "Nouvelle demande SHOPY",
    "Identifiant : " + dossierId,
    "",
    "CLIENT",
    "Nom : " + (payload.fullName || ""),
    "Entreprise : " + (payload.company || ""),
    "Telephone : " + (payload.phone || ""),
    "Email : " + (payload.email || ""),
    "Ville : " + (payload.city || ""),
    "Pays : " + (payload.country || ""),
    "Type de client : " + (payload.clientType || ""),
    "",
    "ACTIVITE",
    "Secteur : Immobilier",
    "Description : " + (payload.activityDescription || ""),
    "Types de biens : " + arrayText(payload.propertyTypes),
    "Zones : " + (payload.zones || ""),
    "Nombre approximatif de biens : " + (payload.propertyCount || ""),
    "Domaine existant : " + (payload.existingDomain || ""),
    "Adresse du domaine : " + (payload.domainAddress || ""),
    "Logo : " + (payload.hasLogo || ""),
    "Photos/descriptions : " + (payload.hasPhotos || ""),
    "",
    "PROJET",
    "Objectifs : " + arrayText(payload.objectives),
    "Observations : " + (payload.observations || payload.finalObservations || ""),
    "Offre : " + totals.offerName,
    "Total estime : " + totals.total + " GNF",
    "Acompte indicatif : " + totals.deposit + " GNF",
    "Solde indicatif : " + totals.balance + " GNF",
    "Options : " + arrayText(payload.options),
    "",
    "Acceptation : " + (payload.acceptingName || ""),
    "Version des conditions : " + (payload.contractVersion || ""),
    "",
    "Consulter le classeur SHOPY_CRM prive."
  ].join("\n");
  var emailOptions = {
    to: adminEmail,
    subject: subject,
    body: body
  };
  if (String(payload.email || "").trim()) emailOptions.replyTo = String(payload.email).trim();
  MailApp.sendEmail(emailOptions);
}

function sanitizeSheetValue(value) {
  if (value === undefined || value === null) return "";
  var text = String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return text;
}

function arrayText(value) {
  return Array.isArray(value) ? value.join(", ") : (value || "");
}

function sanitizeNotificationError(error) {
  var text = error && error.message ? String(error.message) : "Erreur inconnue";
  return text.substring(0, 500);
}

function submissionResponse(result, requestId) {
  var allowedParentOrigin = getAllowedParentOrigin();
  var postScript = "";
  if (allowedParentOrigin) {
    postScript =
      "try {" +
      "  window.parent.postMessage(" +
      JSON.stringify(JSON.stringify({
        type: "shopy_submission_result",
        requestId: requestId,
        result: result
      })) +
      ", " + JSON.stringify(allowedParentOrigin) + ");" +
      "} catch (e) {}";
  }

  var html = [
    "<!doctype html><html><body><script>",
    postScript,
    "<\\/script></body></html>"
  ].join("");
  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getAllowedParentOrigin() {
  var configured = PropertiesService.getScriptProperties()
    .getProperty("SHOPY_ALLOWED_PARENT_ORIGIN") || "https://tesla-657.github.io";
  var match = String(configured).trim().match(/^https?:\/\/[^\/]+/i);
  return match ? match[0] : "";
}
