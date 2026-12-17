const express = require("express");
const auth = require("../services/localAuth");

const router = express.Router();

router.post("/login", auth.login);
router.get("/me", auth.requireAuth, auth.currentUser);
router.post("/logout", auth.requireAuth, auth.logout);

module.exports = router;
