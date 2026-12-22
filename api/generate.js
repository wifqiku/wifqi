const MODEL = "fal-ai/wan/v2.7/text-to-video";
const BASE = "https://queue.fal.run/";

function safeQueueUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && u.hostname === "queue.fal.run" && u.pathname.startsWith("/fal-ai/wan/v2.7/text-to-video/") ? u.toString() : null;
  } catch { return null; }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const key = process.env.FAL_KEY;
  if (!key) return res.status(503).json({ message: "FAL_KEY belum dipasang. Tambahkan di Vercel → Project Settings → Environment Variables." });

  if (req.method === "POST") {
    const { prompt, engine = "fal", mode = "text-to-video", ratio = "9:16", duration = 5 } = req.body || {};
    if (engine !== "fal") return res.status(400).json({ message: "Provider yang tersedia saat ini adalah fal.ai." });
    if (mode !== "text-to-video") return res.status(400).json({ message: "Mode yang tersedia saat ini adalah text-to-video." });
    if (typeof prompt !== "string" || !prompt.trim()) return res.status(400).json({ message: "Prompt wajib diisi." });
    if (prompt.length > 5000) return res.status(400).json({ message: "Prompt maksimal 5000 karakter." });
    const ratios = ["9:16", "16:9", "1:1", "4:3", "3:4"];
    const seconds = Number(duration);
    if (!ratios.includes(ratio) || !Number.isInteger(seconds) || seconds < 2 || seconds > 15) return res.status(400).json({ message: "Rasio atau durasi tidak didukung. Durasi WAN 2.7 adalah 2–15 detik." });
    try {
      const upstream = await fetch(BASE + MODEL, {
        method: "POST",
        headers: { "Authorization": "Key " + key, "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          aspect_ratio: ratio,
          resolution: "720p",
          duration: seconds,
          enable_prompt_expansion: true,
          enable_safety_checker: true,
          negative_prompt: "flicker, inconsistent face, changing clothes, deformed hands, unnatural motion, jitter, low quality, text, watermark"
        })
      });
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) return res.status(upstream.status).json({ message: data.detail || data.message || "Provider menolak permintaan.", provider: data });
      const status_url = safeQueueUrl(data.status_url);
      const response_url = safeQueueUrl(data.response_url);
      if (!data.request_id || !status_url || !response_url) return res.status(502).json({ message: "Respons antrean provider tidak lengkap." });
      return res.status(202).json({ request_id: data.request_id, status: data.status || "IN_QUEUE", status_url, response_url, model: MODEL });
    } catch (error) {
      return res.status(502).json({ message: "Tidak dapat menghubungi fal.ai: " + error.message });
    }
  }

  if (req.method === "GET") {
    const statusUrl = safeQueueUrl(req.query?.statusUrl);
    const responseUrl = safeQueueUrl(req.query?.responseUrl);
    if (!statusUrl || !responseUrl) return res.status(400).json({ message: "URL status tidak valid." });
    try {
      const statusRes = await fetch(statusUrl, { headers: { "Authorization": "Key " + key } });
      const statusData = await statusRes.json().catch(() => ({}));
      if (!statusRes.ok) return res.status(statusRes.status).json({ message: statusData.detail || "Gagal membaca status provider." });
      if (statusData.status !== "COMPLETED") return res.status(200).json({ status: statusData.status || "IN_PROGRESS" });
      const resultRes = await fetch(responseUrl, { headers: { "Authorization": "Key " + key } });
      const resultData = await resultRes.json().catch(() => ({}));
      if (!resultRes.ok) return res.status(resultRes.status).json({ status: "COMPLETED", message: resultData.detail || "Generasi video gagal." });
      const videoUrl = resultData.video?.url;
      if (!videoUrl) return res.status(502).json({ status: "COMPLETED", message: "Provider selesai tetapi tidak mengembalikan file video." });
      return res.status(200).json({ status: "COMPLETED", videoUrl, contentType: resultData.video.content_type || "video/mp4", fileName: resultData.video.file_name || null });
    } catch (error) {
      return res.status(502).json({ message: "Gagal memeriksa hasil video: " + error.message });
    }
  }
  return res.status(405).json({ message: "Method not allowed" });
}