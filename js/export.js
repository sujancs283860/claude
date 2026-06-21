/* export.js — produce submission-oriented exports from a stored record.
 *
 *  - JSON: full fidelity backup / interchange
 *  - CSV : line-listing friendly for spreadsheets / line-list review
 *  - E2B(R3)-style XML: a SIMPLIFIED mapping of key fields to the ICH ICSR
 *    structure that PvPI's VigiFlow consumes. It is a starting template, not a
 *    schema-validated E2B(R3) message.
 */
(function (global) {
  "use strict";

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || "text/plain" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function esc(v) {
    if (v === undefined || v === null) return "";
    return String(v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // yyyy-mm-dd  ->  yyyymmdd (E2B date format CS=102)
  function e2bDate(v) {
    if (!v) return "";
    return String(v).replace(/-/g, "");
  }

  function toJSON(record) {
    return JSON.stringify(record, null, 2);
  }

  function toCSV(records) {
    var cols = {};
    records.forEach(function (r) {
      Object.keys(r).forEach(function (k) {
        if (typeof r[k] !== "object") cols[k] = true;
      });
    });
    var headers = Object.keys(cols);
    var rows = [headers.join(",")];
    records.forEach(function (r) {
      rows.push(
        headers
          .map(function (h) {
            var v = r[h] == null ? "" : String(r[h]);
            if (/[",\n]/.test(v)) v = '"' + v.replace(/"/g, '""') + '"';
            return v;
          })
          .join(",")
      );
    });
    return rows.join("\n");
  }

  // Simplified E2B(R3)-style ICSR. Tags use familiar E2B element names so the
  // structure is recognisable to anyone mapping into VigiFlow.
  function toE2B(r) {
    var serious = r.serious ? "1" : "2";
    var isDevice = r.type === "device";
    var productName = isDevice ? r.deviceName : r.medName;
    var eventText = isDevice ? r.eventDescription : r.reactionDescription;
    var onset = isDevice ? r.eventDate : r.reactionOnsetDate;

    var lines = [];
    lines.push('<?xml version="1.0" encoding="UTF-8"?>');
    lines.push('<!-- Simplified ICH E2B(R3)-style ICSR. NOT schema-validated. -->');
    lines.push("<ichicsr>");
    lines.push("  <ichicsrmessageheader>");
    lines.push("    <messagetype>ichicsr</messagetype>");
    lines.push("    <messageformatversion>2.1</messageformatversion>");
    lines.push("    <messagenumb>" + esc(r.id) + "</messagenumb>");
    lines.push("    <messagedate>" + e2bDate((r.createdAt || "").slice(0, 10)) + "</messagedate>");
    lines.push("  </ichicsrmessageheader>");
    lines.push("  <safetyreport>");
    lines.push("    <safetyreportid>" + esc(r.id) + "</safetyreportid>");
    lines.push("    <primarysourcecountry>IN</primarysourcecountry>");
    lines.push("    <serious>" + serious + "</serious>");
    lines.push("    <receivedate>" + e2bDate(r.reportDate || (r.createdAt || "").slice(0, 10)) + "</receivedate>");
    lines.push("    <primarysource>");
    lines.push("      <reportergivename>" + esc(r.reporterName) + "</reportergivename>");
    lines.push("      <qualification>" + esc(r.reporterType) + "</qualification>");
    lines.push("    </primarysource>");
    lines.push("    <patient>");
    lines.push("      <patientinitial>" + esc(r.patientInitials) + "</patientinitial>");
    if (r.ageValue) lines.push("      <patientonsetage>" + esc(r.ageValue) + "</patientonsetage>");
    if (r.gender) lines.push("      <patientsex>" + esc(r.gender) + "</patientsex>");
    if (r.weightKg) lines.push("      <patientweight>" + esc(r.weightKg) + "</patientweight>");
    lines.push("      <reaction>");
    lines.push("        <reactionmeddrapt>" + esc(eventText) + "</reactionmeddrapt>");
    if (onset) lines.push("        <reactionstartdate>" + e2bDate(onset) + "</reactionstartdate>");
    lines.push("        <reactionoutcome>" + esc(r.outcome) + "</reactionoutcome>");
    lines.push("      </reaction>");
    if (isDevice) {
      lines.push("      <medicaldevice>");
      lines.push("        <devicetradename>" + esc(r.deviceName) + "</devicetradename>");
      lines.push("        <devicemanufacturer>" + esc(r.deviceManufacturer) + "</devicemanufacturer>");
      lines.push("        <devicemodelnumber>" + esc(r.deviceModelNo) + "</devicemodelnumber>");
      lines.push("        <devicelotnumber>" + esc(r.deviceBatchLotNo) + "</devicelotnumber>");
      lines.push("        <deviceudi>" + esc(r.deviceUdi) + "</deviceudi>");
      lines.push("      </medicaldevice>");
    } else {
      lines.push("      <drug>");
      lines.push("        <drugcharacterization>1</drugcharacterization>");
      lines.push("        <medicinalproduct>" + esc(r.medName) + "</medicinalproduct>");
      lines.push("        <drugbatchnumb>" + esc(r.medBatchNo) + "</drugbatchnumb>");
      lines.push("        <drugdosagetext>" + esc(r.medDose) + "</drugdosagetext>");
      lines.push("        <drugindication>" + esc(r.medIndication) + "</drugindication>");
      lines.push("        <actiondrug>" + esc(r.actionTaken) + "</actiondrug>");
      lines.push("      </drug>");
    }
    lines.push("      <summary>");
    lines.push("        <narrativeincludeclinical>" + esc(eventText) + "</narrativeincludeclinical>");
    lines.push("      </summary>");
    lines.push("    </patient>");
    lines.push("  </safetyreport>");
    lines.push("</ichicsr>");
    return lines.join("\n");
  }

  global.Exporter = {
    download: download,
    toJSON: toJSON,
    toCSV: toCSV,
    toE2B: toE2B
  };
})(window);
