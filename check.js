const files = ['admin.js', 'banners.js', 'categories.js', 'finance.js', 'orders.js', 'products.js', 'shops.js', 'upload.js', 'wallet.js', 'users.js'];
files.forEach(f => {
  try {
    require('./src/routes/' + f);
    console.log(f + ': OK');
  } catch (e) {
    console.log(f + ': ERROR - ' + e.message.split('\n')[0]);
  }
});
