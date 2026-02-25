import multer from "multer"

const upload = multer({ dest: "uploads/", limits: { fileSize: 5 * 2 ** 20 } })

export default upload
