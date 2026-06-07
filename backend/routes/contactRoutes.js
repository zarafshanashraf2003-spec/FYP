const express = require("express");
const { authenticateToken, requireAdmin } = require("../middleware/auth");
const {
  createContactMessage,
  getContactMessages,
  updateContactMessage,
  deleteContactMessage,
} = require("../controllers/contactController");

const router = express.Router();

router.post("/", createContactMessage);
router.get("/", authenticateToken, requireAdmin, getContactMessages);
router.put("/:messageId", authenticateToken, requireAdmin, updateContactMessage);
router.delete("/:messageId", authenticateToken, requireAdmin, deleteContactMessage);

module.exports = router;
