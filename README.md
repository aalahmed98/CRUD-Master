# CRUD Master

A microservices setup for a movie streaming platform: an **API Gateway** that talks to an **Inventory API** (HTTP) and a **Billing API** (RabbitMQ). Each service runs in its own Vagrant VM.

## Stack

- **Node.js** (Express, Sequelize, amqplib, http-proxy-middleware, dotenv)
- **PostgreSQL** (movies DB on inventory-vm, orders DB on billing-vm)
- **RabbitMQ** (on billing-vm; gateway sends messages, billing consumes them)
- **Vagrant** + **VirtualBox** (3 VMs)
- **PM2** (process manager in each VM)

## Architecture (per project spec)

| VM            | Contents                                      |
|---------------|-----------------------------------------------|
| **gateway-vm**   | API Gateway only                              |
| **inventory-vm**| Inventory API + PostgreSQL (`movies` DB)      |
| **billing-vm**  | Billing API + PostgreSQL (`orders` DB) + RabbitMQ |

- Gateway proxies `/api/movies` to the Inventory API (HTTP) and sends `/api/billing` payloads to RabbitMQ (`billing_queue`). Billing app consumes the queue and writes to `orders`.

## Prerequisites

- [VirtualBox](https://www.virtualbox.org/) (or equivalent)
- [Vagrant](https://www.vagrantup.com/)
- [Postman](https://www.postman.com/) (for testing)

## Build and run

### 1. Start the VMs

From the project root:

```bash
vagrant up
vagrant status   # confirm gateway-vm, inventory-vm, billing-vm are running
```

### 2. Provision (install Node, PM2, PostgreSQL, RabbitMQ per VM)

If the VMs were already up before the scripts existed, run:

```bash
vagrant provision gateway-vm
vagrant provision inventory-vm
vagrant provision billing-vm
```

### 3. Start the apps with PM2 (inside each VM)

**Gateway VM**

```bash
vagrant ssh gateway-vm
cd ~/srcs/api-gateway
pm2 start server.js --name gateway_app
pm2 list
exit
```

**Inventory VM**

```bash
vagrant ssh inventory-vm
cd ~/srcs/inventory-app
pm2 start server.js --name inventory_app
pm2 list
exit
```

**Billing VM**

```bash
vagrant ssh billing-vm
cd ~/srcs/billing-app
pm2 start server.js --name billing_app
pm2 list
exit
```

### 4. Test with Postman

Use the **gateway** IP and port (not localhost unless you added port forwarding):

- **Gateway URL:** `http://192.168.56.10:3000`
- **Movies:** `POST/GET/PUT/DELETE` `http://192.168.56.10:3000/api/movies` and `http://192.168.56.10:3000/api/movies/:id`
- **Billing:** `POST` `http://192.168.56.10:3000/api/billing` with JSON body `user_id`, `number_of_items`, `total_amount`

Example POST /api/movies (Content-Type: application/json):

```json
{ "title": "A new movie", "description": "Very short description" }
```

Example POST /api/billing:

```json
{ "user_id": "20", "number_of_items": "99", "total_amount": "250" }
```

## Environment variables

All non-secret config is in the **root `.env`** (and in each app’s `.env` where needed). No credentials are hardcoded in source.

- Root `.env`: `POSTGRES_*`, `MOVIES_DB`, `ORDERS_DB`, `GATEWAY_PORT`, `INVENTORY_PORT`, `RABBITMQ_URL` (gateway → billing-vm), `INVENTORY_URL` (gateway → inventory-vm).
- `srcs/api-gateway/.env`: overrides for gateway (RabbitMQ and Inventory URLs).
- `srcs/billing-app/.env`: for billing-vm (RabbitMQ and DB on localhost).

## Scripts (`scripts/`)

- **setup_gateway.sh**: Installs Node.js 18, PM2, and runs `npm install` for the api-gateway. No DB or RabbitMQ on this VM.
- **setup_inventory.sh**: Installs Node.js 18, PM2, PostgreSQL, creates `movies` DB and postgres user, runs `npm install` for inventory-app.
- **setup_billing.sh**: Installs Node.js 18, PM2, PostgreSQL, RabbitMQ, creates `orders` DB and RabbitMQ user for the gateway, runs `npm install` for billing-app.

## PM2 (audit)

- List: `sudo pm2 list`
- Stop: `sudo pm2 stop billing_app` (or `gateway_app` / `inventory_app`)
- Start: `sudo pm2 start billing_app`

## API documentation

- **OpenAPI (Swagger):** `openapi.yaml` at the project root. Import into SwaggerHub or any OpenAPI tool.
- **Postman:** Import `postman/CRUD-Master-Gateway.postman_collection.json` into Postman to test all Gateway endpoints (movies + billing). Set `baseUrl` to `http://192.168.56.10:3000` if needed.

## Design choices

- **One app per VM** to match the project and audit.
- **RabbitMQ on billing-vm** so the gateway sends messages to `192.168.56.12` and the billing app consumes from localhost.
- **Synced folder** `./srcs` → `~/srcs` in each VM so code is shared; run `npm install` on the host or in the VM (provision runs it in the VM).
- **PM2 process names**: `gateway_app`, `inventory_app`, `billing_app` to match the audit commands.
