const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

(async () => {
  const SQL = await initSqlJs();
  const dbPath = path.join(__dirname, 'data.db');
  const buffer = fs.readFileSync(dbPath);
  const db = new SQL.Database(buffer);
  
  const users = db.exec("SELECT email, password_hash, password FROM users LIMIT 5");
  console.log('Users schema and data:', JSON.stringify(users, null, 2));
  
  db.close();
})();
