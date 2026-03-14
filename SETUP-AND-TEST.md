# CRUD Master — Setup and Test Guide

Follow this from top to bottom: first get everything running, then run the tests to confirm it works (and to rehearse for the audit).

---

# Part 1: Setup (get everything working)

## Prerequisites

- **VirtualBox** (or equivalent) installed
- **Vagrant** installed
- **Postman** installed
- Terminal: PowerShell or Command Prompt (from **project root**)

**Project root** = the folder that contains `Vagrantfile`, `README.md`, and `srcs/`.

---

## Step 1: Start the three VMs

From the **project root**:

```bash
vagrant up
```

Wait until all three VMs are up. Then:

```bash
vagrant status
```

**Expected:** `gateway-vm`, `inventory-vm`, and `billing-vm` all show `running`.

---

## Step 2: Provision the VMs (install Node, PM2, PostgreSQL, RabbitMQ)

From the **project root**:

```bash
vagrant provision gateway-vm
vagrant provision inventory-vm
vagrant provision billing-vm
```

This runs the scripts in `scripts/` and installs everything each VM needs. If `npm install` hangs in a VM, run `npm install` in each app folder **on your Windows machine** (see README), then try again.

---

## Step 3: Start the apps with PM2 (inside each VM)

Use **three separate terminal sessions** (or repeat: ssh → start app → exit).

### 3a. Gateway

```bash
vagrant ssh gateway-vm
cd ~/srcs/api-gateway
pm2 start server.js --name gateway_app
pm2 list
exit
```

You should see `gateway_app` in the list. **You can exit after each VM** — PM2 keeps the app running in the background.

### 3b. Inventory

```bash
vagrant ssh inventory-vm
cd ~/srcs/inventory-app
pm2 start server.js --name inventory_app
pm2 list
exit
```

You should see `inventory_app` in the list.

### 3c. Billing

```bash
vagrant ssh billing-vm
cd ~/srcs/billing-app
pm2 start server.js --name billing_app
pm2 list
exit
```

You should see `billing_app` in the list.

---

## Step 4: Quick smoke test

In **Postman**:

1. **POST** `http://192.168.56.10:3000/api/movies`  
   - Body: raw, JSON  
   - `{ "title": "A new movie", "description": "Very short description" }`  
   - **Expected:** Status **200**, body = created movie (id, title, description, etc.).

2. **GET** `http://192.168.56.10:3000/api/movies`  
   - **Expected:** Status **200**, JSON array with at least the movie you just created.

3. **POST** `http://192.168.56.10:3000/api/billing`  
   - Body: raw, JSON  
   - `{ "user_id": "20", "number_of_items": "99", "total_amount": "250" }`  
   - **Expected:** Status **200**, e.g. `{ "status": "Order sent to billing queue" }`.

If all three succeed, your setup is working. Then run Part 2 to verify everything end-to-end (and match the audit).

---

# Part 2: Tests (verify everything — and rehearse for the audit)

Use **Gateway URL:** `http://192.168.56.10:3000` (gateway-vm IP, port 3000).

---

## Test 1: Inventory API — POST and GET movies

1. **POST** `http://192.168.56.10:3000/api/movies/`  
   - Headers: `Content-Type: application/json`  
   - Body (raw JSON):
   ```json
   {
     "title": "A new movie",
     "description": "Very short description"
   }
   ```
   - **Pass:** Response status **200** and body is the created movie (JSON).

2. **GET** `http://192.168.56.10:3000/api/movies/`  
   - **Pass:** Status **200** and body is a JSON array containing the movie you just added (e.g. same title and description).

---

## Test 2: Postman collection

1. In Postman: **Import** → choose file:  
   `postman/CRUD-Master-Gateway.postman_collection.json`
2. Use the imported requests (Movies + Billing).
3. **Pass:**  
   - All **Movies** methods work: GET all, GET by id, POST, PUT, DELETE by id, DELETE all.  
   - **Billing** POST works.  
   - Base URL is `http://192.168.56.10:3000` (or set collection variable `baseUrl` to that).

---

## Test 3: PostgreSQL — Inventory (movies DB)

1. `vagrant ssh inventory-vm`
2. `sudo -i -u postgres`
3. `psql`
4. In `psql`: `\l`  
   - **Pass:** List of databases includes **movies**.
5. In `psql`: `\c movies`
6. In `psql`: `TABLE movies;`  
   - **Pass:** Rows are shown and match the movies you created via the API (e.g. "A new movie").
7. Exit: `\q`, then `exit`, then `exit`.

---

## Test 4: Billing API — POST and gateway returns 200

1. **POST** `http://192.168.56.10:3000/api/billing/`  
   - Headers: `Content-Type: application/json`  
   - Body:
   ```json
   {
     "user_id": "20",
     "number_of_items": "99",
     "total_amount": "250"
   }
   ```
   - **Pass:** Status **200** (e.g. “Order sent to billing queue”).

---

## Test 5: PM2 — Stop billing, gateway still returns 200

1. `vagrant ssh billing-vm`
2. `sudo pm2 stop billing_app`
3. `sudo pm2 list`  
   - **Pass:** `billing_app` is **stopped** (not “online”).
4. In **Postman**, **POST** again to `http://192.168.56.10:3000/api/billing/` with:
   ```json
   {
     "user_id": "22",
     "number_of_items": "10",
     "total_amount": "50"
   }
   ```
   - **Pass:** Status **200** even though the billing app is stopped (message is queued in RabbitMQ).
5. Leave billing stopped for the next test.

---

## Test 6: PostgreSQL — Billing (orders DB), order 20 present, 22 not yet

1. Still on **billing-vm** (or `vagrant ssh billing-vm`).
2. `sudo -i -u postgres`
3. `psql`
4. `\l`  
   - **Pass:** **orders** is in the list.
5. `\c orders`
6. `TABLE orders;`  
   - **Pass:**  
     - There is a row with **user_id = 20** (from the first billing POST).  
     - There is **no** row with **user_id = 22** (billing was stopped when you sent that one).
7. `\q`, then `exit` (twice if needed to get back to host).

---

## Test 7: Resilience — Start billing again, order 22 appears

1. `vagrant ssh billing-vm`
2. `sudo pm2 start billing_app`
3. Wait a few seconds for the app to consume the queue.
4. `sudo -i -u postgres`
5. `psql`
6. `\c orders`
7. `TABLE orders;`  
   - **Pass:** There is now a row with **user_id = 22** (the message was processed after restart).

---

# Checklist summary

| # | What | Pass when |
|---|------|-----------|
| 1 | POST/GET movies | 200 and JSON as above |
| 2 | Postman collection | Import works; all methods return expected responses |
| 3 | inventory-vm Postgres | `\l` shows `movies`; `TABLE movies;` shows your movies |
| 4 | POST billing | 200 |
| 5 | PM2 stop billing | `billing_app` stopped; POST /api/billing still 200 |
| 6 | orders DB | `orders` in `\l`; order 20 present; order 22 **not** present |
| 7 | PM2 start billing | Order 22 **appears** in `orders` after restart |

If all rows in the table pass, your setup and behavior match what the audit expects. Use this file as your single place to follow setup and then run through the tests.
