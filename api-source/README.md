# Used-Car Reality Check

A React and Express hackathon prototype for first-time buyers in Hyderabad. All listings and maintenance costs are fictional demo data.

## Run locally

1. Install Node.js 22.12+ and extract the ZIP.
2. Open the extracted folder containing package.json in VS Code.
3. Open Terminal > New Terminal and run these commands in order:

```powershell
npm.cmd install
npm.cmd test
npm.cmd run build
npm.cmd start
```

4. Open http://127.0.0.1:5000 and click Analyze car. Stop with Ctrl+C. On macOS/Linux use npm instead of npm.cmd.

## Demo

Select Swift VXi, 2020, 55000 km and ₹345000. Six listings produce a ₹442500–₹467500 asking-price range. Change price to ₹455000 to clear the price warning. Change km to 8000 to trigger the mileage check. Try year 2012 for insufficient data.

## How it works

The API accepts POST /api/analyze with model, year, km and price. analysis.js matches petrol manual cars of the same model within one year and 20000 km. Five matches enable an interpolated interquartile price range. Asking prices over 15% below its lower bound trigger a warning. Annual mileage below the tenth percentile of age-matched peers triggers a records check. The service budget varies by model. An optional wear allowance applies from five years or 50000 km. These heuristic thresholds are for demonstration. The app cannot establish accident history or actual mechanical condition.

## Editing

Change listings in data.js, logic in analysis.js, interface in main.jsx and appearance in style.css. server.js serves the API and built frontend. Rebuild and restart after edits, or run npm.cmd run dev in a second terminal with the API running for live frontend edits. Tests live in analysis.test.js.
