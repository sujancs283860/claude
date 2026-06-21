/* schema.js — declarative definitions of the reporting forms.
 *
 * Field sections mirror the official Indian forms so captured data is
 * submission-ready:
 *   - Drug:   PvPI "Suspected Adverse Drug Reaction Reporting Form"
 *   - Device: MvPI "Medical Device Adverse Event Reporting Form"
 *
 * Causality categories follow the WHO-UMC system. Seriousness criteria follow
 * the ICH E2B(R3) / CIOMS definitions used by PvPI.
 */
(function (global) {
  "use strict";

  var GENDER = ["Male", "Female", "Other", "Unknown"];
  var AGE_UNITS = ["Years", "Months", "Days"];

  var SERIOUSNESS_CRITERIA = [
    "Death",
    "Life-threatening",
    "Hospitalisation / Prolonged hospitalisation",
    "Disability / Incapacity",
    "Congenital anomaly / Birth defect",
    "Other medically important condition"
  ];

  var OUTCOME = [
    "Recovered / Resolved",
    "Recovering / Resolving",
    "Not recovered / Not resolved",
    "Recovered with sequelae",
    "Fatal",
    "Unknown"
  ];

  var WHO_CAUSALITY = [
    "Certain",
    "Probable / Likely",
    "Possible",
    "Unlikely",
    "Conditional / Unclassified",
    "Unassessable / Unclassifiable"
  ];

  var REPORTER_TYPE = [
    "Physician",
    "Pharmacist",
    "Nurse",
    "Dentist",
    "Other healthcare professional",
    "Consumer / Patient",
    "Other"
  ];

  // ---- Shared sections -----------------------------------------------------
  var patientSection = {
    title: "A. Patient Information",
    fields: [
      { name: "patientInitials", label: "Patient initials", type: "text", required: true, hint: "No full names — use initials only (privacy)" },
      { name: "ageValue", label: "Age at onset", type: "number", placeholder: "e.g. 34" },
      { name: "ageUnit", label: "Age unit", type: "select", options: AGE_UNITS, default: "Years" },
      { name: "gender", label: "Gender", type: "select", options: GENDER },
      { name: "weightKg", label: "Weight (kg)", type: "number" },
      { name: "ipOpNo", label: "IP / OP No.", type: "text", hint: "Hospital record number if applicable" }
    ]
  };

  function reporterSection() {
    return {
      title: "E. Reporter Details",
      fields: [
        { name: "reporterName", label: "Reporter name", type: "text", required: true },
        { name: "reporterType", label: "Occupation", type: "select", options: REPORTER_TYPE },
        { name: "reporterOrg", label: "Organisation / Hospital / AMC", type: "text", hint: "ADR Monitoring Centre, hospital, or company" },
        { name: "reporterAddress", label: "Address", type: "textarea" },
        { name: "reporterPin", label: "PIN code", type: "text" },
        { name: "reporterPhone", label: "Phone", type: "text" },
        { name: "reporterEmail", label: "Email", type: "text" },
        { name: "reportDate", label: "Date of this report", type: "date" }
      ]
    };
  }

  // ---- Drug ADR form (PvPI) ------------------------------------------------
  var drugSchema = {
    type: "drug",
    label: "Suspected Adverse Drug Reaction Report",
    basis: "PvPI Suspected ADR Reporting Form",
    sections: [
      patientSection,
      {
        title: "B. Suspected Adverse Reaction",
        fields: [
          { name: "reactionOnsetDate", label: "Date reaction started", type: "date", required: true },
          { name: "reactionStopDate", label: "Date reaction stopped", type: "date" },
          { name: "reactionDescription", label: "Describe the reaction / problem", type: "textarea", required: true, full: true, hint: "Signs, symptoms, diagnosis, course" }
        ]
      },
      {
        title: "C. Suspected Medication",
        fields: [
          { name: "medName", label: "Medicine name (brand / generic)", type: "text", required: true },
          { name: "medManufacturer", label: "Manufacturer / Marketer", type: "text" },
          { name: "medBatchNo", label: "Batch / Lot No.", type: "text" },
          { name: "medExpiry", label: "Expiry date", type: "date" },
          { name: "medDose", label: "Dose used", type: "text", placeholder: "e.g. 500 mg" },
          { name: "medRoute", label: "Route of administration", type: "text", placeholder: "e.g. Oral, IV" },
          { name: "medFrequency", label: "Frequency", type: "text", placeholder: "e.g. BD, TDS" },
          { name: "medTherapyStart", label: "Therapy start date", type: "date" },
          { name: "medTherapyStop", label: "Therapy stop date", type: "date" },
          { name: "medIndication", label: "Reason for use (indication)", type: "text", full: true }
        ]
      },
      {
        title: "D. Outcome & Assessment",
        fields: [
          { name: "seriousnessCriteria", label: "Seriousness (tick all that apply)", type: "checkbox-group", options: SERIOUSNESS_CRITERIA, full: true },
          { name: "outcome", label: "Outcome", type: "select", options: OUTCOME },
          { name: "actionTaken", label: "Action taken with drug", type: "select", options: ["Drug withdrawn", "Dose reduced", "Dose increased", "Dose not changed", "Not applicable", "Unknown"] },
          { name: "dechallenge", label: "Dechallenge (on stopping)", type: "select", options: ["Positive (reaction abated)", "Negative", "Not applicable", "Unknown"] },
          { name: "rechallenge", label: "Rechallenge (on restarting)", type: "select", options: ["Positive (reaction recurred)", "Negative", "Not done", "Unknown"] },
          { name: "causality", label: "Causality (WHO-UMC)", type: "select", options: WHO_CAUSALITY },
          { name: "relevantTests", label: "Relevant tests / lab data with dates", type: "textarea", full: true },
          { name: "concomitantMeds", label: "Concomitant medicines (incl. self-medication & herbal)", type: "textarea", full: true },
          { name: "medicalHistory", label: "Relevant medical / medication history", type: "textarea", full: true, hint: "Allergies, pregnancy, smoking, alcohol, hepatic/renal status, etc." }
        ]
      },
      reporterSection()
    ]
  };

  // ---- Medical device form (MvPI) -----------------------------------------
  var deviceSchema = {
    type: "device",
    label: "Medical Device Adverse Event Report",
    basis: "MvPI Medical Device Adverse Event Reporting Form",
    sections: [
      patientSection,
      {
        title: "B. Adverse Event Details",
        fields: [
          { name: "eventDate", label: "Date of event", type: "date", required: true },
          { name: "eventAwareDate", label: "Date reporter became aware", type: "date" },
          { name: "eventDescription", label: "Describe the adverse event", type: "textarea", required: true, full: true, hint: "What happened, patient harm, device malfunction" },
          { name: "seriousnessCriteria", label: "Seriousness (tick all that apply)", type: "checkbox-group", options: SERIOUSNESS_CRITERIA, full: true },
          { name: "outcome", label: "Patient outcome", type: "select", options: OUTCOME }
        ]
      },
      {
        title: "C. Medical Device Details",
        fields: [
          { name: "deviceName", label: "Device trade / brand name", type: "text", required: true },
          { name: "deviceCommonName", label: "Common / generic name", type: "text" },
          { name: "deviceManufacturer", label: "Manufacturer", type: "text" },
          { name: "deviceModelNo", label: "Model No.", type: "text" },
          { name: "deviceCatalogueNo", label: "Catalogue / Reference No.", type: "text" },
          { name: "deviceBatchLotNo", label: "Batch / Lot No.", type: "text" },
          { name: "deviceSerialNo", label: "Serial No.", type: "text" },
          { name: "deviceUdi", label: "UDI (Unique Device Identifier)", type: "text" },
          { name: "deviceMfgDate", label: "Manufacturing date", type: "date" },
          { name: "deviceExpiry", label: "Expiry / Use-by date", type: "date" },
          { name: "deviceCategory", label: "Device category / class", type: "text", placeholder: "e.g. Class B implant, IVD" }
        ]
      },
      {
        title: "D. Device Usage & Status",
        fields: [
          { name: "deviceImplantable", label: "Implantable device?", type: "select", options: ["No", "Yes"] },
          { name: "deviceImplantDate", label: "Date of implant", type: "date" },
          { name: "deviceExplantDate", label: "Date of explant", type: "date" },
          { name: "deviceUseType", label: "Use type", type: "select", options: ["Single use", "Reusable", "Unknown"] },
          { name: "deviceReturned", label: "Device returned to manufacturer?", type: "select", options: ["No", "Yes", "Not applicable"] },
          { name: "deviceOperator", label: "Device operator", type: "select", options: ["Healthcare professional", "Patient", "Caregiver", "Other"] },
          { name: "deviceUsedPerIFU", label: "Used per Instructions For Use?", type: "select", options: ["Yes", "No", "Unknown"] }
        ]
      },
      reporterSection()
    ]
  };

  global.Schema = {
    drug: drugSchema,
    device: deviceSchema,
    SERIOUSNESS_CRITERIA: SERIOUSNESS_CRITERIA,
    get: function (type) { return type === "device" ? deviceSchema : drugSchema; }
  };
})(window);
