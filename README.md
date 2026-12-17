# Defence Blockchain Supply Chain

A local demonstration of an ammunition supply-chain tracker. The React UI talks to an Express API and a local Ethereum-compatible chain; MongoDB stores batch details off-chain, while the contracts store batch hashes and custody events.

> **Offline use:** after dependencies, the Solidity compiler, Ganache, and MongoDB have been installed and prepared, the running application uses only `localhost` and does not need Polygon, Infura, Alchemy, or internet access. A completely fresh machine with no cached installers or npm packages cannot install itself while offline. See [Prepare for an offline machine](#prepare-for-an-offline-machine).

## What is in this repository?

The runnable application is in `defence-blockchain-machinelearning/`:

- `frontend/` — React/Vite web app (port `3000`)
- `backend/` — Express API and blockchain event listener (port `5000`)
- `smart-contracts/` — RBAC and ammunition contracts, Truffle migrations (local chain port `7545`)

There is also a separate `smart-contracts/` directory at the repository root. The commands below use the nested application directory, not that older directory.

The event listener currently logs blockchain events; despite the project name and comments, this checkout does not include a trained ML model or perform ML inference.

## Requirements

- Node.js 20 LTS or newer and npm
- MongoDB Community Server running locally
- Ganache Desktop (or a compatible local Ethereum JSON-RPC node) listening on `127.0.0.1:7545`
- Truffle CLI for compiling, migrating, and testing the contracts
- A browser with MetaMask installed if you want to use wallet-based UI features

The following instructions use a terminal from the repository root unless a step says otherwise.

## Prepare for an offline machine

Do this while internet access is available, or obtain the installers/packages through your organization:

1. Install Node.js, MongoDB Community Server, Ganache Desktop, and Truffle.
2. Clone/download this repository and install all JavaScript dependencies:

   ```sh
   cd defence-blockchain-machinelearning
   cd frontend
   npm install
   cd ../backend
   npm ci
   cd ../smart-contracts
   npm ci
   npm install --global truffle
   ```

   The frontend currently has no lockfile, so `npm install` resolves and creates one. Keep that lockfile and the installed `node_modules` for repeatable offline setup.
3. Start Ganache on port `7545`, then compile once while connected so Truffle can download/cache Solidity `0.8.24`:

   ```sh
   cd smart-contracts
   truffle compile
   ```

4. Keep the repository, installed Node packages, Ganache and MongoDB on the offline machine. If you need to install packages on that machine, npm must already have the package tarballs cached; use `npm ci --offline` where a lockfile exists, or `npm install --offline` in `frontend/`.

Once prepared, disconnect from the internet and use the run steps below. Do not use the Polygon deployment script for offline operation.

## Configure and run locally

### 1. Start MongoDB

Start the local MongoDB service. For example:

```sh
# Linux systems using systemd
sudo systemctl start mongod

# Windows, from an elevated Command Prompt
net start MongoDB
```

MongoDB must accept connections at `mongodb://127.0.0.1:27017`. The backend creates/uses the `defenceDB` database.

### 2. Start the local blockchain

Open Ganache Desktop and start the workspace. The screenshot's RPC endpoint, `http://127.0.0.1:7545`, matches this project's local Truffle configuration. Keep the same workspace/accounts running while using the app; resetting the workspace removes the deployed contracts and chain data.

Ganache is the local blockchain node. You do not import the Solidity files into the Ganache window: `smart-contracts/truffle-config.js` tells Truffle to connect to Ganache at `127.0.0.1:7545`, and the Truffle migration deploys the contracts there. The `network_id: "*"` setting accepts Ganache's network ID (the screenshot displays `5777`). **Network ID and chain ID are different settings.** For MetaMask, use the chain ID configured for the Ganache workspace; do not assume the displayed network ID is the chain ID.

### 3. Compile and deploy the contracts

In a terminal at the repository root:

```sh
cd defence-blockchain-machinelearning/smart-contracts
truffle compile
truffle migrate --network development --reset
```

The migration deploys `RBAC` first and `AmmunitionAsset` second. Save both addresses printed by Truffle.

### 4. Set contract addresses and backend environment

Edit `defence-blockchain-machinelearning/frontend/src/config.js` and set `RBAC_ADDRESS` and `AMMO_ADDRESS` to the addresses from the migration. `RPC_URL` is configured for the local port `7545`.

Create or edit `defence-blockchain-machinelearning/backend/.env` with local-only values:

```dotenv
PORT=5000
POLYGON_URL=http://127.0.0.1:7545
SERVER_PRIVATE_KEY=<private-key-of-a-local-Ganache-account>
CONTRACT_ADDRESS=<deployed-AmmunitionAsset-address>
```

Use only disposable Ganache accounts and local test credentials. Never put a real wallet key or production secret in this file or in frontend code. The backend connects to the local MongoDB URL directly in `backend/server.js`.

### 5. Assign test roles (first deployment only)

The account that deployed `RBAC` is the command/admin account. The backend signs transactions as `SERVER_PRIVATE_KEY`, so that Ganache account needs a supplier role before it can mint batches. In a terminal:

```sh
cd defence-blockchain-machinelearning/smart-contracts
truffle console --network development
```

At the Truffle console prompt, assign roles to local Ganache accounts (use the same account whose private key is in the backend `.env` as the supplier account):

```js
const rbac = await RBAC.deployed()
const accounts = await web3.eth.getAccounts()
await rbac.assignRole(accounts[1], await rbac.ROLE_CHEMICAL_SUPPLIER(), { from: accounts[0] })
await rbac.assignRole(accounts[1], await rbac.ROLE_AUDITOR(), { from: accounts[0] })
await rbac.assignRole(accounts[2], await rbac.ROLE_AUDITOR(), { from: accounts[0] })
```

The backend uses one signing account for mint, transfer, and audit API requests, so its account (`accounts[1]` in this example) is granted both supplier and auditor roles. The second account is optional for signing in to the auditor UI. To use wallet-based UI features, add a MetaMask custom network with RPC `http://127.0.0.1:7545` and the **chain ID configured for that Ganache workspace**, then import the corresponding Ganache accounts. Exit the console with `.exit`. Reapply roles after redeploying the contracts.

### 6. Start the backend and frontend

Keep each process running in its own terminal. From the repository root:

```sh
cd defence-blockchain-machinelearning/backend
npm run dev
```

```sh
cd defence-blockchain-machinelearning/frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The API health check is [http://localhost:5000/api/health](http://localhost:5000/api/health). The Vite development server proxies `/api` requests to the backend.

### 7. Stop the application

Press `Ctrl+C` in the frontend and backend terminals. Stop Ganache and MongoDB using their desktop/service controls when finished.

## Useful commands

Run these from the indicated directory:

| Purpose | Directory | Command |
| --- | --- | --- |
| Start backend with file watching | `defence-blockchain-machinelearning/backend` | `npm run dev` |
| Start backend without file watching | `defence-blockchain-machinelearning/backend` | `npm start` |
| Start frontend development server | `defence-blockchain-machinelearning/frontend` | `npm run dev` |
| Build frontend assets | `defence-blockchain-machinelearning/frontend` | `npm run build` |
| Preview built frontend | `defence-blockchain-machinelearning/frontend` | `npm run preview` |
| Compile Solidity contracts | `defence-blockchain-machinelearning/smart-contracts` | `truffle compile` |
| Deploy/reset contracts on local Ganache | `defence-blockchain-machinelearning/smart-contracts` | `truffle migrate --network development --reset` |
| Run contract tests | `defence-blockchain-machinelearning/smart-contracts` | `truffle test` |

## Troubleshooting

- **Cannot connect to RPC:** confirm Ganache is running on `127.0.0.1:7545`; confirm `POLYGON_URL` and `frontend/src/config.js` use that same port.
- **Contract not found / invalid address:** deploy contracts again, then update both frontend addresses and backend `CONTRACT_ADDRESS`.
- **Backend contract calls fail with access denied:** grant the backend Ganache account the required contract role as described above; verify its private key matches the Ganache workspace.
- **MongoDB connection error:** start MongoDB and confirm it is listening on `127.0.0.1:27017`.
- **Offline compile tries to access the network:** run `truffle compile` once while online before going offline so the configured Solidity compiler is cached. Alternatively retain the checked-in compiled artifacts and avoid changing contract sources.
- **Ganache has been reset:** redeploy the contracts, update addresses, and grant roles again.

## Security note

Use only local test accounts for this demo. Do not publish private keys, mnemonics, API credentials, or real classified data. Any credentials previously committed to a repository should be treated as exposed and rotated.
