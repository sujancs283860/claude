/* app.js — hash router, view rendering, and form handling for VigilReport. */
(function (global) {
  "use strict";

  var view = document.getElementById("view");

  // ---------- helpers -------------------------------------------------------
  function el(html) {
    var t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }

  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }

  function fmtDate(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  function setActiveNav(route) {
    var links = document.querySelectorAll("#main-nav a");
    for (var i = 0; i < links.length; i++) {
      links[i].classList.toggle("active", links[i].getAttribute("data-route") === route);
    }
  }

  // ---------- field rendering ----------------------------------------------
  function renderField(f, values) {
    var v = values && values[f.name] != null ? values[f.name] : (f.default || "");
    var id = "f_" + f.name;
    var req = f.required ? ' <span class="req">*</span>' : "";
    var hint = f.hint ? '<span class="hint">' + f.hint + "</span>" : "";
    var cls = "field" + (f.full ? " full" : "");
    var control = "";

    if (f.type === "textarea") {
      control = '<textarea id="' + id + '" name="' + f.name + '">' + escapeHtml(v) + "</textarea>";
    } else if (f.type === "select") {
      var opts = '<option value="">— Select —</option>';
      f.options.forEach(function (o) {
        opts += '<option value="' + escapeHtml(o) + '"' + (o === v ? " selected" : "") + ">" + escapeHtml(o) + "</option>";
      });
      control = '<select id="' + id + '" name="' + f.name + '">' + opts + "</select>";
    } else if (f.type === "checkbox-group") {
      var chosen = Array.isArray(v) ? v : [];
      var boxes = f.options
        .map(function (o) {
          var checked = chosen.indexOf(o) > -1 ? " checked" : "";
          return '<label><input type="checkbox" name="' + f.name + '" value="' + escapeHtml(o) + '"' + checked + " /> " + escapeHtml(o) + "</label>";
        })
        .join("");
      control = '<div class="checkbox-group">' + boxes + "</div>";
    } else {
      var ph = f.placeholder ? ' placeholder="' + escapeHtml(f.placeholder) + '"' : "";
      var step = f.type === "number" ? ' step="any"' : "";
      control = '<input type="' + (f.type || "text") + '" id="' + id + '" name="' + f.name + '" value="' + escapeHtml(v) + '"' + ph + step + " />";
    }

    return (
      '<div class="' + cls + '">' +
      '<label for="' + id + '">' + escapeHtml(f.label) + req + "</label>" +
      hint + control +
      "</div>"
    );
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ---------- views ---------------------------------------------------------
  function viewDashboard() {
    setActiveNav("dashboard");
    var s = Store.stats();
    var reports = Store.list();

    var statsHtml =
      '<div class="stats">' +
      '<div class="stat"><div class="num">' + s.total + '</div><div class="label">Total reports</div></div>' +
      '<div class="stat"><div class="num">' + s.drug + '</div><div class="label">Drug ADRs</div></div>' +
      '<div class="stat"><div class="num">' + s.device + '</div><div class="label">Device events</div></div>' +
      '<div class="stat"><div class="num">' + s.serious + '</div><div class="label">Serious cases</div></div>' +
      "</div>";

    var body;
    if (!reports.length) {
      body =
        '<div class="card"><div class="empty"><div class="big">📋</div>' +
        "<p>No reports yet. Capture your first adverse event report.</p>" +
        '<div class="btn-row" style="justify-content:center">' +
        '<a class="btn btn-primary" href="#/report/drug">+ New Drug ADR</a>' +
        '<a class="btn" href="#/report/device">+ New Device Event</a>' +
        "</div></div></div>";
    } else {
      var rows = reports
        .map(function (r) {
          var product = r.type === "device" ? r.deviceName : r.medName;
          var event = r.type === "device" ? r.eventDescription : r.reactionDescription;
          var typeBadge = r.type === "device"
            ? '<span class="badge badge-device">Device</span>'
            : '<span class="badge badge-drug">Drug</span>';
          var serBadge = r.serious
            ? '<span class="badge badge-serious">Serious</span>'
            : '<span class="badge badge-nonserious">Non-serious</span>';
          return (
            '<tr class="row-link" data-id="' + r.id + '">' +
            "<td><code>" + r.id + "</code></td>" +
            "<td>" + typeBadge + "</td>" +
            "<td>" + escapeHtml(product || "—") + "</td>" +
            "<td>" + escapeHtml((event || "—").slice(0, 60)) + (event && event.length > 60 ? "…" : "") + "</td>" +
            "<td>" + serBadge + "</td>" +
            "<td>" + fmtDate(r.createdAt) + "</td>" +
            "</tr>"
          );
        })
        .join("");

      body =
        '<div class="card"><div class="table-wrap"><table>' +
        "<thead><tr><th>Case ID</th><th>Type</th><th>Product</th><th>Event</th><th>Seriousness</th><th>Created</th></tr></thead>" +
        "<tbody>" + rows + "</tbody></table></div></div>";
    }

    view.innerHTML =
      '<h2 class="page-title">Dashboard</h2>' +
      '<p class="page-sub">Suspected adverse drug reactions and medical device adverse events.</p>' +
      statsHtml +
      '<div class="btn-row" style="margin-bottom:1rem">' +
      '<a class="btn btn-primary" href="#/report/drug">+ New Drug ADR</a>' +
      '<a class="btn" href="#/report/device">+ New Device Event</a>' +
      (reports.length ? '<button class="btn" id="export-all-csv">⬇ Export all (CSV)</button>' : "") +
      "</div>" +
      body;

    var rowsEls = view.querySelectorAll(".row-link");
    for (var i = 0; i < rowsEls.length; i++) {
      rowsEls[i].addEventListener("click", function () {
        location.hash = "#/report/view/" + this.getAttribute("data-id");
      });
    }
    var expBtn = document.getElementById("export-all-csv");
    if (expBtn) {
      expBtn.addEventListener("click", function () {
        Exporter.download("vigilreport-line-list.csv", Exporter.toCSV(Store.list()), "text/csv");
        toast("Exported line list as CSV");
      });
    }
  }

  function viewForm(type) {
    setActiveNav(type === "device" ? "report-device" : "report-drug");
    var schema = Schema.get(type);

    var sectionsHtml = schema.sections
      .map(function (sec) {
        var fieldsHtml = sec.fields
          .map(function (f) { return renderField(f, null); })
          .join("");
        return (
          '<div class="form-section"><h3>' + escapeHtml(sec.title) + "</h3>" +
          '<div class="field-grid">' + fieldsHtml + "</div></div>"
        );
      })
      .join("");

    view.innerHTML =
      '<h2 class="page-title">' + escapeHtml(schema.label) + "</h2>" +
      '<p class="page-sub">Based on the <strong>' + escapeHtml(schema.basis) + "</strong>. Fields marked <span class=\"req\">*</span> are the minimum for a valid case.</p>" +
      '<div class="callout info">Enter patient <strong>initials only</strong> — never full names or identifiers. This protects patient privacy as required by PvPI reporting guidance.</div>' +
      '<form id="report-form" class="card">' + sectionsHtml +
      '<div class="form-actions">' +
      '<button type="submit" class="btn btn-primary">Save report</button>' +
      '<a class="btn" href="#/dashboard">Cancel</a>' +
      "</div></form>";

    document.getElementById("report-form").addEventListener("submit", function (e) {
      e.preventDefault();
      saveForm(this, schema);
    });
  }

  function collectForm(form, schema) {
    var data = { type: schema.type };
    schema.sections.forEach(function (sec) {
      sec.fields.forEach(function (f) {
        if (f.type === "checkbox-group") {
          var checked = form.querySelectorAll('input[name="' + f.name + '"]:checked');
          data[f.name] = Array.prototype.map.call(checked, function (c) { return c.value; });
        } else {
          var node = form.elements[f.name];
          data[f.name] = node ? node.value.trim() : "";
        }
      });
    });
    // Derive the serious boolean from any seriousness criterion being ticked.
    data.serious = Array.isArray(data.seriousnessCriteria) && data.seriousnessCriteria.length > 0;
    return data;
  }

  function validate(form, schema) {
    var missing = [];
    schema.sections.forEach(function (sec) {
      sec.fields.forEach(function (f) {
        if (f.required) {
          var node = form.elements[f.name];
          if (!node || !String(node.value).trim()) missing.push(f.label);
        }
      });
    });
    return missing;
  }

  function saveForm(form, schema) {
    var missing = validate(form, schema);
    if (missing.length) {
      toast("Please complete: " + missing.join(", "));
      return;
    }
    var data = collectForm(form, schema);
    var rec = Store.create(data);
    toast("Report " + rec.id + " saved");
    location.hash = "#/report/view/" + rec.id;
  }

  function detailItem(label, value, full) {
    if (Array.isArray(value)) value = value.join(", ");
    if (value == null || value === "") value = "—";
    return (
      '<div class="detail-item' + (full ? " full" : "") + '">' +
      '<span class="k">' + escapeHtml(label) + "</span>" +
      '<span class="v">' + escapeHtml(value) + "</span></div>"
    );
  }

  function viewDetail(id) {
    setActiveNav(null);
    var r = Store.get(id);
    if (!r) {
      view.innerHTML = '<div class="card"><div class="empty"><p>Report not found.</p><a class="btn" href="#/dashboard">Back to dashboard</a></div></div>';
      return;
    }
    var schema = Schema.get(r.type);

    var sectionsHtml = schema.sections
      .map(function (sec) {
        var items = sec.fields
          .map(function (f) { return detailItem(f.label, r[f.name], f.full || f.type === "textarea" || f.type === "checkbox-group"); })
          .join("");
        return '<div class="card"><h2>' + escapeHtml(sec.title) + '</h2><div class="detail-grid">' + items + "</div></div>";
      })
      .join("");

    var typeBadge = r.type === "device"
      ? '<span class="badge badge-device">Medical Device</span>'
      : '<span class="badge badge-drug">Drug ADR</span>';
    var serBadge = r.serious
      ? '<span class="badge badge-serious">Serious</span>'
      : '<span class="badge badge-nonserious">Non-serious</span>';

    view.innerHTML =
      '<h2 class="page-title">' + escapeHtml(r.id) + " &nbsp;" + typeBadge + " " + serBadge + "</h2>" +
      '<p class="page-sub">' + escapeHtml(schema.label) + " · Created " + fmtDate(r.createdAt) + "</p>" +
      '<div class="btn-row" style="margin-bottom:1.25rem">' +
      '<button class="btn" id="exp-json">⬇ JSON</button>' +
      '<button class="btn" id="exp-csv">⬇ CSV</button>' +
      '<button class="btn btn-primary" id="exp-e2b">⬇ E2B(R3)-style XML</button>' +
      '<a class="btn" href="#/dashboard">Back</a>' +
      '<button class="btn btn-danger" id="del-report">Delete</button>' +
      "</div>" +
      sectionsHtml +
      '<div class="card"><h2>PvPI / VigiFlow submission preview (E2B(R3)-style)</h2>' +
      '<div class="callout">This is a simplified mapping to help you prepare a VigiFlow/E2B submission. It is a template, not a schema-validated E2B(R3) message. Coordinate with IPC/PvPI for official submission.</div>' +
      '<pre class="code">' + escapeHtml(Exporter.toE2B(r)) + "</pre></div>";

    document.getElementById("exp-json").addEventListener("click", function () {
      Exporter.download(r.id + ".json", Exporter.toJSON(r), "application/json");
      toast("Exported JSON");
    });
    document.getElementById("exp-csv").addEventListener("click", function () {
      Exporter.download(r.id + ".csv", Exporter.toCSV([r]), "text/csv");
      toast("Exported CSV");
    });
    document.getElementById("exp-e2b").addEventListener("click", function () {
      Exporter.download(r.id + ".xml", Exporter.toE2B(r), "application/xml");
      toast("Exported E2B(R3)-style XML");
    });
    document.getElementById("del-report").addEventListener("click", function () {
      if (confirm("Delete report " + r.id + "? This cannot be undone.")) {
        Store.remove(r.id);
        toast("Report deleted");
        location.hash = "#/dashboard";
      }
    });
  }

  function viewAbout() {
    setActiveNav("about");
    view.innerHTML =
      '<h2 class="page-title">About VigilReport & PvPI</h2>' +
      '<div class="card">' +
      "<h2>What this app does</h2>" +
      "<p>VigilReport captures <strong>suspected adverse drug reactions (ADRs)</strong> and " +
      "<strong>medical device adverse events</strong> in the field structure used by India's national " +
      "pharmacovigilance programmes, so your data is submission-ready.</p>" +
      "<ul>" +
      "<li><strong>PvPI</strong> — Pharmacovigilance Programme of India, run by the Indian Pharmacopoeia Commission (IPC), the WHO Collaborating Centre / National Coordination Centre.</li>" +
      "<li><strong>MvPI</strong> — Materiovigilance Programme of India, for medical devices, also coordinated by IPC.</li>" +
      "<li>Cases flow into WHO-UMC's <strong>VigiFlow</strong> and contribute to the global <strong>VigiBase</strong> database.</li>" +
      "<li>The data standard for case reports is <strong>ICH E2B(R3)</strong>; events are coded in <strong>MedDRA</strong>.</li>" +
      "</ul></div>" +
      '<div class="card">' +
      "<h2>Working with PvPI (\u201ctie-up / co-sponsor\u201d)</h2>" +
      "<p>There is no public write API to push cases directly into PvPI. Practical paths to collaborate:</p>" +
      "<ul>" +
      "<li>Register as / partner with an <strong>ADR Monitoring Centre (AMC)</strong> under PvPI.</li>" +
      "<li>Submit cases via the official ADR form, the PvPI helpline (1800-180-3024), or VigiFlow as an authorised user.</li>" +
      "<li>For an MoU / co-sponsorship, approach <strong>IPC, Ghaziabad</strong> with this tool as your submission-ready data asset.</li>" +
      "<li>Use the <strong>E2B(R3)-style export</strong> as the basis for a validated VigiFlow import.</li>" +
      "</ul>" +
      '<div class="callout">VigilReport is an independent open tool. It is not affiliated with, or endorsed by, IPC/PvPI/CDSCO. Verify current forms and processes on official sources before submission.</div>' +
      "</div>";
  }

  // ---------- router --------------------------------------------------------
  function router() {
    var hash = location.hash || "#/dashboard";
    var parts = hash.replace(/^#\//, "").split("/");

    if (parts[0] === "report" && parts[1] === "drug") return viewForm("drug");
    if (parts[0] === "report" && parts[1] === "device") return viewForm("device");
    if (parts[0] === "report" && parts[1] === "view" && parts[2]) return viewDetail(parts[2]);
    if (parts[0] === "about") return viewAbout();
    return viewDashboard();
  }

  global.addEventListener("hashchange", router);
  global.addEventListener("DOMContentLoaded", router);
  // In case the script loads after DOMContentLoaded already fired.
  if (document.readyState !== "loading") router();
})(window);
