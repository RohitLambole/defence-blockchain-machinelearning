const express = require("express");
const { ethers } = require("ethers");
const Batch = require("../models/Batch");
const { ammunitionContract } = require("../services/blockchain");
const auth = require("../services/localAuth");

const router = express.Router();
const TRANSFER_ROLES = [
    "CHEMICAL_SUPPLIER",
    "METALLURGY_SUPPLIER",
    "MANUFACTURER",
    "ASSEMBLER",
    "QUALITY_CONTROL",
    "AUDITOR",
    "INVENTORY",
    "COMMAND",
];
const roleHash = (role) => ethers.id(`ROLE_${role}`);

router.use(auth.requireAuth);

// 1. MINT BATCH: Called by the Manufacturer/Supplier's local scanner
router.post("/mint", auth.requireRole("CHEMICAL_SUPPLIER", "METALLURGY_SUPPLIER"), async (req, res) => {
    try {
        const { batchId, supplierName, materialType, weightKg, classifiedSpecs, supplierRole } = req.body;
        if (supplierRole !== req.auth.role) {
            return res.status(403).json({ error: "The selected supplier role does not match your account." });
        }

        // Step A: We combine the highly classified specs into a single string
        const secretString = `${supplierName}-${materialType}-${weightKg}-${classifiedSpecs}`;
        
        // Step B: Cryptographic Hash Generation
        const secretHash = ethers.keccak256(ethers.toUtf8Bytes(secretString));

        // Step C: Save readable data ONLY to the secure Off-Chain Database
        const newBatch = new Batch({
            batchId,
            supplierName,
            materialType,
            weightKg,
            classifiedSpecs,
            secretHash
        });
        await newBatch.save();

        // Step D: Send the transaction to the local Ganache blockchain.
        // Notice we only send the Hash, NOT the classified data.
        const tx = await ammunitionContract.mintBatch(batchId, secretHash, roleHash(supplierRole));
        
        // Wait for the local chain to confirm the block.
        const receipt = await tx.wait();

        res.status(201).json({
            message: "Batch successfully minted and secured!",
            databaseRecord: "Created",
            blockchainTransactionHash: receipt.hash
        });

    } catch (error) {
        console.error("Mint Error:", error);
        res.status(500).json({ error: error.message });
    }
});

// 2. INITIATE TRANSFER: Called when the crate is loaded onto the truck
router.post("/transfer", auth.requireRole(...TRANSFER_ROLES), async (req, res) => {
    try {
        const { batchId, nextRole } = req.body;
        if (!TRANSFER_ROLES.includes(nextRole)) {
            return res.status(400).json({ error: "Unknown transfer destination role." });
        }

        const batch = await ammunitionContract.batches(batchId);
        if (batch.manufactureDate === 0n) {
            return res.status(404).json({ error: "Batch was not found on the local blockchain." });
        }
        if (batch.currentLocation !== roleHash(req.auth.role)) {
            return res.status(403).json({ error: "Your account role does not currently hold this batch." });
        }

        // Directly ping the blockchain
        const tx = await ammunitionContract.initiateTransfer(batchId, roleHash(nextRole));
        const receipt = await tx.wait();

        res.status(200).json({
            message: "Transfer initiated successfully. Crate is now In-Transit.",
            blockchainTransactionHash: receipt.hash
        });
    } catch (error) {
        console.error("Transfer Error:", error);
        res.status(500).json({ error: error.message });
    }
});

// 3. AUDITOR VERIFICATION: Called by the Border Inspector's offline scanner
router.post("/audit", auth.requireRole("AUDITOR", "QUALITY_CONTROL"), async (req, res) => {
    try {
        const { batchId, scannedSecretString } = req.body;

        // The auditor scans the physical physical crate features and the software 
        // generates the hash locally.
        const auditorComputedHash = ethers.keccak256(ethers.toUtf8Bytes(scannedSecretString));

        // Submit the hash to the smart contract for the ultimate test!
        const tx = await ammunitionContract.auditorVerifyTransfer(batchId, auditorComputedHash);
        const receipt = await tx.wait();

        res.status(200).json({
            message: "Audit submitted successfully to the local blockchain. Check its events for verification or an ambiguity flag.",
            blockchainTransactionHash: receipt.hash
        });
    } catch (error) {
        console.error("Audit Error:", error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
