# Motorcheck Gallery

Run npm start with Node.js 24 installed. Open the local address printed in the terminal. Browse the showroom directly. Use Customer login to send an enquiry, or Dealer portal to manage incoming enquiries. Use the running server for all pages. Each of the 18 listings opens a dashboard and buyer report with a demo risk score, maintenance budget and EMI calculator.

## Hackathon walkthrough

Search the 18 listings by model or city. Filter by body style and reported condition. Open a car to compare its asking price and discounted price, review specifications and features, and read the six inspection categories.

Choose Buy this car or Free test drive to open the request form. Submitted enquiries appear in the customer account and the shared Motorcheck dealer inbox. Older device-only requests remain visible in the original customer browser. These are demo enquiries. Prices, discounts, condition reports and listings are fictional, and photos illustrate the models. No money is collected and no appointment is confirmed.

The Buyer report page retains the original ten-model valuation tool, sample scenarios, city comparisons, print view and accounts. Run the local server to use accounts.


## Dealer access and recovery

Dealer registration requires the invitation printed in the local server terminal. The dealer signup code is ADITHYAPORTAL. Dealers share the single Motorcheck showroom inbox. Customers can track New, Contacted and Closed statuses in My requests. 

## Inventory assistant

Ask Motorcheck filters the local catalogue by city, model, body style and budget. To enable generated answers, set OPENAI_API_KEY before starting the server. MOTORCHECK_AI_MODEL optionally selects the model. When enabled, questions and matched inventory are sent to OpenAI. Without a key, the assistant returns local search results.

## Sign-in setup

Customer and dealer accounts can reuse an email. Choose a unique username for each password account. Optional Indian mobile numbers are sign-in identifiers used with the account password. Numbers are unique within each role. For a legacy account sharing its email with a newer account in the same role, sign in with legacy: followed by the old email. Google accounts are identified by Google subject and role, separate from password accounts. New Google dealers must choose Create account and enter the showroom invitation first.

For Google, create a Web application OAuth client, set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the server environment, and register the exact callback URL, for example http://127.0.0.1:4210/api/google/callback. Use that same hostname and port to visit the app. Set PORT to keep the port stable. For emailed password resets set RESEND_API_KEY and MOTORCHECK_MAIL_FROM (a verified sender). Restart npm start after configuring providers.
