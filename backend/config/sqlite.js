const fs = require("fs");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const { sqliteDbPath } = require("./environment");

const initializeSQLite = () => {
  return new Promise((resolve, reject) => {
    const resolvedDbPath = path.isAbsolute(sqliteDbPath)
      ? sqliteDbPath
      : path.resolve(__dirname, "..", sqliteDbPath);
    const dataDirectory = path.dirname(resolvedDbPath);

    if (!fs.existsSync(dataDirectory)) {
      fs.mkdirSync(dataDirectory, { recursive: true });
    }

    const db = new sqlite3.Database(resolvedDbPath, (openError) => {
      if (openError) {
        console.error("SQLite connection failed:", openError.message);
        reject(openError);
        return;
      }

      console.log("SQLite connected successfully");

      db.serialize(() => {
        db.run("PRAGMA foreign_keys = ON");

        db.run(
          `CREATE TABLE IF NOT EXISTS specializations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE
          )`
        );

        db.run(
          `CREATE TABLE IF NOT EXISTS clinic_services (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            clinic_id INTEGER NOT NULL,
            service_name TEXT NOT NULL
          )`
        );

        const sampleSpecializations = [
          "General Medicine",
          "Cardiology",
          "Dermatology",
          "Pediatrics",
        ];
        const insertStatement = db.prepare(
          "INSERT OR IGNORE INTO specializations (name) VALUES (?)"
        );

        sampleSpecializations.forEach((name) => insertStatement.run(name));
        insertStatement.finalize((seedError) => {
          db.close((closeError) => {
            if (seedError) {
              reject(seedError);
              return;
            }
            if (closeError) {
              console.error("SQLite shutdown failed:", closeError.message);
              reject(closeError);
              return;
            }

            console.log("SQLite reference tables initialized");
            resolve();
          });
        });
      });
    });
  });
};

module.exports = initializeSQLite;
