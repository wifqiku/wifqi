export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({message:"Method not allowed"});
 const key=process.env.GEMINI_API_KEY;
 if(!key)return res.status(503).json({message:"GEMINI_API_KEY belum dipasang di Vercel. Storyboard lokal tetap bisa dipakai."});
 const {story,character="",setting="",style="cinematic realistic live-action"}=req.body||{};
 if(typeof story!=="string"||story.trim().length<40)return res.status(400).json({message:"Cerpen minimal 40 karakter."});
 if(story.length>24000)return res.status(400).json({message:"Cerpen maksimal 24.000 karakter."});
 const instruction="Bertindak sebagai penulis skenario dan sutradara film. Analisis cerpen berikut dan ubah menjadi 3 sampai 12 adegan berurutan. Pertahankan semua peristiwa penting, motivasi tokoh, sebab-akibat, emosi, dan akhir cerita. Jangan mengarang karakter penting baru. Jaga konsistensi wajah, usia, rambut, pakaian, properti, lokasi, waktu, cuaca dan pencahayaan. Setiap adegan harus dapat divisualisasikan sebagai satu shot video 5-10 detik. Tulis prompt visual berbahasa Inggris yang spesifik: subjek, aksi, ekspresi, kamera, gerak kamera, cahaya, suasana, dan detail kontinuitas. Hindari dialog panjang, teks layar, subtitle, watermark. Gaya visual: "+style+". Panduan tokoh: "+(character||"ikuti cerpen")+". Panduan latar: "+(setting||"ikuti cerpen")+".\nKembalikan HANYA JSON valid dengan bentuk {\"title\":\"judul\",\"summary\":\"ringkasan singkat\",\"continuity\":\"panduan konsistensi umum\",\"scenes\":[{\"story\":\"inti kejadian adegan dalam bahasa Indonesia\",\"visual_prompt\":\"prompt video visual dalam bahasa Inggris\",\"camera\":\"jenis shot dan gerak kamera\",\"transition\":\"cara sambung ke adegan berikutnya\"}]}.\\nCERITA:\\n"+story;
 try{
  const upstream=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify({contents:[{role:"user",parts:[{text:instruction}]}],generationConfig:{responseMimeType:"application/json",temperature:0.35,maxOutputTokens:8192}})});
  const data=await upstream.json().catch(()=>({}));
  if(!upstream.ok)return res.status(upstream.status).json({message:data.error?.message||"Gemini gagal menganalisis cerpen."});
  const raw=data.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("")||"";
  let parsed;try{parsed=JSON.parse(raw)}catch{return res.status(502).json({message:"Gemini mengembalikan format yang tidak valid. Coba lagi."})}
  if(!Array.isArray(parsed.scenes)||!parsed.scenes.length)return res.status(502).json({message:"Gemini tidak menghasilkan daftar adegan."});
  const scenes=parsed.scenes.slice(0,12).map((s,i)=>({number:i+1,story:String(s.story||""),prompt:String(s.visual_prompt||""),camera:String(s.camera||""),transition:String(s.transition||"")}));
  return res.status(200).json({title:String(parsed.title||"Cerpen"),summary:String(parsed.summary||""),continuity:String(parsed.continuity||""),scenes});
 }catch(error){return res.status(502).json({message:"Tidak dapat menghubungi Gemini: "+error.message})}
}