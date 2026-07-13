// netlify/functions/setup-paystack-products.js
//
// ONE-TIME USE: creates a Paystack "Product" for every bundle in your
// catalog, so they show up in the dropdown when you build your Payment
// Page. Visit this function's URL once in your browser to run it:
//
//   https://YOUR-SITE.netlify.app/.netlify/functions/setup-paystack-products?key=YOUR_ADMIN_API_PASSWORD
//
// It reuses the PAYSTACK_SECRET_KEY and ADMIN_API_PASSWORD you already
// set in Netlify's environment variables - no new setup needed.
//
// Safe to run more than once, but it WILL create duplicate products if
// you do - so only run it again if you've deleted the old ones first.

const NETWORKS = { mtn: "MTN", telecel: "Telecel", airteltigo: "AirtelTigo" };

const BUNDLES = {
  mtn: [
    { gb: 1, price: 6, validity: "1 day" },
    { gb: 2.5, price: 12, validity: "3 days" },
    { gb: 5, price: 22, validity: "7 days" },
    { gb: 10, price: 40, validity: "30 days" },
    { gb: 20, price: 75, validity: "30 days" },
    { gb: 50, price: 170, validity: "30 days" },
  ],
  telecel: [
    { gb: 1, price: 6, validity: "1 day" },
    { gb: 3, price: 15, validity: "3 days" },
    { gb: 6, price: 25, validity: "7 days" },
    { gb: 12, price: 45, validity: "30 days" },
    { gb: 25, price: 80, validity: "30 days" },
    { gb: 60, price: 180, validity: "30 days" },
  ],
  airteltigo: [
    { gb: 1.5, price: 6, validity: "1 day" },
    { gb: 3, price: 13, validity: "3 days" },
    { gb: 7, price: 24, validity: "7 days" },
    { gb: 15, price: 42, validity: "30 days" },
    { gb: 30, price: 78, validity: "30 days" },
    { gb: 75, price: 175, validity: "30 days" },
  ],
};

// NOTE: if you changed prices in admin.html, update the numbers above to
// match before running this, so Paystack Products reflect your real prices.

exports.handler = async (event) => {
  const key = event.queryStringParameters?.key;
  if (!process.env.ADMIN_API_PASSWORD || key !== process.env.ADMIN_API_PASSWORD) {
    return { statusCode: 401, body: "Unauthorized. Add ?key=YOUR_ADMIN_API_PASSWORD to the URL." };
  }

  const results = [];

  for (const [netKey, list] of Object.entries(BUNDLES)) {
    for (const b of list) {
      const name = `${NETWORKS[netKey]} ${b.gb}GB (${b.validity})`;
      const description = `${NETWORKS[netKey]} data bundle - ${b.gb}GB, valid for ${b.validity}. Delivered instantly via Mobile Money payment.`;
      try {
        const res = await fetch("https://api.paystack.co/product", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          },
          body: JSON.stringify({
            name,
            description,
            price: Math.round(b.price * 100), // cedis -> pesewas
            currency: "GHS",
            unlimited: true,
          }),
        });
        const data = await res.json();
        results.push({ name, ok: res.ok && data.status, message: data.message });
      } catch (err) {
        results.push({ name, ok: false, message: err.message });
      }
    }
  }

  const succeeded = results.filter((r) => r.ok).length;

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ created: succeeded, total: results.length, results }, null, 2),
  };
};
