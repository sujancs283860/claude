/* storage.js — local persistence layer for VigilReport.
 * Uses localStorage for the MVP. The Store API is intentionally small so it can
 * later be swapped for a REST/IndexedDB backend without touching the UI code. */
(function (global) {
  "use strict";

  var KEY = "vigilreport.reports.v1";

  function readAll() {
    try {
      var raw = global.localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error("Failed to read reports:", e);
      return [];
    }
  }

  function writeAll(list) {
    global.localStorage.setItem(KEY, JSON.stringify(list));
  }

  // Worldwide-unique-ish case id, prefixed so it reads like a PvPI worksheet id.
  function makeId() {
    var d = new Date();
    var stamp =
      String(d.getFullYear()) +
      String(d.getMonth() + 1).padStart(2, "0") +
      String(d.getDate()).padStart(2, "0");
    var rand = Math.random().toString(36).slice(2, 7).toUpperCase();
    return "VR-" + stamp + "-" + rand;
  }

  var Store = {
    list: function () {
      return readAll().sort(function (a, b) {
        return (b.createdAt || "").localeCompare(a.createdAt || "");
      });
    },

    get: function (id) {
      return readAll().filter(function (r) { return r.id === id; })[0] || null;
    },

    create: function (record) {
      var list = readAll();
      var now = new Date().toISOString();
      record.id = makeId();
      record.createdAt = now;
      record.updatedAt = now;
      record.status = record.status || "draft";
      list.push(record);
      writeAll(list);
      return record;
    },

    update: function (id, patch) {
      var list = readAll();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) {
          Object.assign(list[i], patch, { updatedAt: new Date().toISOString() });
          writeAll(list);
          return list[i];
        }
      }
      return null;
    },

    remove: function (id) {
      writeAll(readAll().filter(function (r) { return r.id !== id; }));
    },

    stats: function () {
      var list = readAll();
      return {
        total: list.length,
        drug: list.filter(function (r) { return r.type === "drug"; }).length,
        device: list.filter(function (r) { return r.type === "device"; }).length,
        serious: list.filter(function (r) { return r.serious === true; }).length
      };
    }
  };

  global.Store = Store;
})(window);
