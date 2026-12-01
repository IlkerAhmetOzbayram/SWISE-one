// Microsoft (Entra ID) hesabı bağlantısı: Teams içinden girişte kişi, Microsoft hesabının
// değişmez kimliğiyle (oid) eşleştirilir. İlk girişte e-posta ile bulunur ve oid kaydedilir.

module.exports = {
  id: 10,
  name: 'microsoft-hesabi',
  up(db) {
    db.exec(`
      ALTER TABLE users ADD COLUMN ms_oid TEXT;
      CREATE UNIQUE INDEX users_ms_oid ON users (ms_oid) WHERE ms_oid IS NOT NULL;
    `);
  },
};
