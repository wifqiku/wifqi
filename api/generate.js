export default function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 return res.status(410).json({message:"Mode berbayar dinonaktifkan. Gunakan generator publik gratis melalui tombol pada aplikasi. Tidak ada permintaan berbayar yang akan dikirim."});
}