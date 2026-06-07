const ContactMessage = require("../models/ContactMessage");

const createContactMessage = async (req, res) => {
  try {
    const { name, email, message } = req.body;

    if (!String(name || "").trim() || !String(email || "").trim() || !String(message || "").trim()) {
      return res.status(400).json({ message: "Name, email, and message are required" });
    }

    const contactMessage = await ContactMessage.create({
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Your message has been sent to the admin team.",
      contactMessage,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getContactMessages = async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status && ["new", "read", "resolved"].includes(status)) query.status = status;

    const messages = await ContactMessage.find(query).sort({ createdAt: -1 });
    res.json({ messages, total: messages.length });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const updateContactMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { status, adminNote } = req.body;

    if (status && !["new", "read", "resolved"].includes(status)) {
      return res.status(400).json({ message: "Invalid contact message status" });
    }

    const updates = {};
    if (status) {
      updates.status = status;
      if (status === "read") updates.readAt = new Date();
      if (status === "resolved") updates.resolvedAt = new Date();
    }
    if (adminNote !== undefined) updates.adminNote = adminNote;

    const contactMessage = await ContactMessage.findByIdAndUpdate(messageId, updates, { new: true });
    if (!contactMessage) return res.status(404).json({ message: "Contact message not found" });

    res.json({ contactMessage, message: "Contact message updated" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const deleteContactMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const deleted = await ContactMessage.findByIdAndDelete(messageId);
    if (!deleted) return res.status(404).json({ message: "Contact message not found" });
    res.json({ message: "Contact message deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  createContactMessage,
  getContactMessages,
  updateContactMessage,
  deleteContactMessage,
};
