const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const db = require("../config/db");

// Create Payment Intent
exports.createPaymentIntent = async (req, res) => {
  const { applicationId } = req.body;

  try {
    // Get application + university fee
    const [application] = await db.query(
      `SELECT a.ApplicationID, u.RequiresApplicationFee, u.ApplicationFeeAmount
       FROM application a
       JOIN university u ON a.UniversityID = u.UniversityID
       WHERE a.ApplicationID = ?`,
      [applicationId]
    );

    if (!application.length) {
      return res.status(404).json({ message: "Application not found" });
    }

    const app = application[0];
    if (!app.RequiresApplicationFee) {
      return res.status(400).json({ message: "No payment required for this university" });
    }

    // Create Stripe PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(app.ApplicationFeeAmount * 100), // cents
      currency: "zar", // ZAR (South African Rand)
      metadata: { applicationId: app.ApplicationID },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      applicationId: app.ApplicationID,
    });
  } catch (err) {
    console.error("Stripe payment error:", err);
    res.status(500).json({ message: "Payment failed", error: err.message });
  }
};
