# EchoLoop — Customer Feedback & Review Management System

## Quick Start (Frontend Only — Zero Setup)
1. Double-click `index.html` in any browser.
2. Everything works immediately: Dashboard KPIs, Chart.js graphs, Submit Feedback form, Reviews CRUD (Reply, Edit, Status, Delete, Helpful votes), CSV Export, and Interactive SQL Console with `.sql` Dump Download.

## Connect Real MySQL Database (XAMPP / Local MySQL)
1. Open phpMyAdmin or MySQL CLI and import `database/schema.sql`.
2. Open a terminal inside `backend/`:
   ```bash
   npm install
   npm start
   ```
3. The REST API runs on `http://localhost:4000/api/reviews` and stores all data in `echoloop_db` (`customer_reviews` & `review_replies` tables).
