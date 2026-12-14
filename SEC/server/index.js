
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { Readable } from "stream";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MAX_SIZE = Number(process.env.MAX_UPLOAD_SIZE_MB || 10) * 1024 * 1024;

app.use(cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
}));

app.use(express.json());

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_SIZE },
});

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "SEC Cloudinary server running",
    });
});

app.post("/api/upload", upload.single("file"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "No file selected" });
        }

        const folder = String(req.body.folder || "general")
            .replace(/[^a-zA-Z0-9_-]/g, "");

        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: `SEC/${folder}`,
                    resource_type: "auto",
                    use_filename: true,
                    unique_filename: true,
                },
                (error, uploaded) => {
                    if (error) reject(error);
                    else resolve(uploaded);
                }
            );

            Readable.from(req.file.buffer).pipe(stream);
        });

        res.json({
            success: true,
            fileName: req.file.originalname,
            mimeType: req.file.mimetype,
            fileSize: req.file.size,
            storagePath: result.public_id,
            downloadUrl: result.secure_url,
            resourceType: result.resource_type,
        });
    } catch (error) {
        console.error("Cloudinary upload error:", error.message);
        res.status(500).json({
            success: false,
            message: "Cloudinary upload failed",
        });
    }
});

app.delete("/api/files", async (req, res) => {
    try {
        const { storagePath, resourceType } = req.body;

        if (!storagePath) {
            return res.status(400).json({
                success: false,
                message: "Storage path required",
            });
        }

        const result = await cloudinary.uploader.destroy(storagePath, {
            resource_type: resourceType || "raw",
            invalidate: true,
        });

        res.json({ success: true, result });
    } catch (error) {
        console.error("Cloudinary delete error:", error.message);
        res.status(500).json({ success: false, message: "Delete failed" });
    }
});

app.listen(PORT, () => {
    console.log(`SEC Cloudinary server running on port ${PORT}`);
});
