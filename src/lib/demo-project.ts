import type { Project } from "./studio-types";

/**
 * DEMO sample project — hand-written example content, NOT produced by AI.
 * Always flagged isDemo so the UI labels it DEMO.
 */
export function makeDemoProject(id: string, now: number): Project {
  const idea = {
    title: "Kenapa Kopi Indonesia Mahal di Luar Negeri?",
    hook: "Secangkir kopi dari Indonesia bisa dijual ratusan ribu di luar negeri—tapi petaninya dapat berapa?",
    angle:
      "Ikuti perjalanan satu biji kopi dari kebun di dataran tinggi sampai ke kafe di kota besar dunia.",
    format: "Storytelling perjalanan",
    targetEmotion: "Penasaran + bangga",
    viralScore: 82,
    reason:
      "Menggabungkan kebanggaan lokal, angka yang mengejutkan, dan visual perjalanan yang mudah diikuti.",
  };
  return {
    id,
    name: "DEMO — Perjalanan Kopi Nusantara",
    niche: "Kuliner & budaya Indonesia",
    nicheKey: "lainnya",
    includeOren: false,
    targetDurationSec: 60,
    videoFormat: "YouTube Shorts 9:16",
    isDemo: true,
    createdAt: now,
    updatedAt: now,
    ideas: [
      idea,
      {
        title: "3 Mitos Kopi yang Masih Dipercaya Orang Indonesia",
        hook: "Kopi hitam bikin maag? Tunggu dulu.",
        angle: "Mitos vs fakta dengan visual eksperimen sederhana di dapur.",
        format: "Mitos vs fakta",
        targetEmotion: "Kaget",
        viralScore: 74,
        reason: "Topik sehari-hari, memancing debat di kolom komentar.",
      },
    ],
    selectedIdea: idea,
    script: {
      title: idea.title,
      hook: idea.hook,
      segments: [
        {
          label: "Setup",
          timing: "0:03–0:12",
          text: "Semua berawal di kebun lereng gunung, jam lima pagi, saat petani memetik buah kopi merah satu per satu.",
          visualNote: "Kabut pagi di kebun kopi, tangan memetik ceri merah.",
        },
        {
          label: "Proses",
          timing: "0:12–0:24",
          text: "Buahnya dijemur, dikupas, lalu disortir dengan tangan. Butuh berminggu-minggu sebelum biji ini siap dikirim.",
          visualNote: "Biji dijemur di para-para bambu, sortir manual.",
        },
        {
          label: "Twist",
          timing: "0:24–0:38",
          text: "Begitu sampai di luar negeri, biji yang sama disangrai, diberi cerita asal-usul, dan dijual berlipat-lipat harganya.",
          visualNote: "Kontras: karung goni di pelabuhan → kafe modern.",
        },
        {
          label: "Payoff",
          timing: "0:38–0:50",
          text: "Jadi yang mahal bukan cuma kopinya—tapi cerita, kualitas, dan kerja keras di baliknya.",
          visualNote: "Close-up cangkir kopi, uap naik, kembali ke wajah petani.",
        },
      ],
      cta: "Kamu tim kopi tubruk atau kopi kafe? Tulis di komentar!",
      estimatedDurationSec: 55,
    },
    scenes: [
      {
        number: 1,
        durationSec: 4,
        shotType: "Extreme close-up",
        visual: "Uap mengepul dari cangkir kopi hitam di meja kayu, latar gelap.",
        narration: idea.hook,
        mood: "Misterius",
        transition: "Match cut ke kabut",
      },
      {
        number: 2,
        durationSec: 9,
        shotType: "Wide → medium",
        visual: "Kebun kopi di lereng gunung saat subuh, kabut tipis, petani memetik ceri merah.",
        narration: "Semua berawal di kebun lereng gunung, jam lima pagi...",
        mood: "Tenang, hangat",
        transition: "Cut",
      },
      {
        number: 3,
        durationSec: 12,
        shotType: "Medium, top-down",
        visual: "Biji kopi dijemur di para-para bambu, tangan menyortir biji satu per satu.",
        narration: "Buahnya dijemur, dikupas, lalu disortir dengan tangan...",
        mood: "Tekun",
        transition: "Whip pan",
      },
      {
        number: 4,
        durationSec: 14,
        shotType: "Split / kontras",
        visual: "Karung goni di pelabuhan, lalu barista menuang kopi di kafe modern di kota besar.",
        narration: "Begitu sampai di luar negeri, biji yang sama disangrai...",
        mood: "Kejutan",
        transition: "Dissolve",
      },
      {
        number: 5,
        durationSec: 12,
        shotType: "Close-up → portrait",
        visual: "Cangkir kopi dengan uap naik, lalu potret petani tersenyum di kebun.",
        narration: "Jadi yang mahal bukan cuma kopinya...",
        mood: "Haru, bangga",
        transition: "Fade to black",
      },
    ],
    imagePrompts: [
      {
        sceneNumber: 1,
        prompt:
          "Extreme close-up of steam rising from a cup of black coffee on a weathered wooden table, dark moody background, single warm key light from the side, shallow depth of field, 85mm lens, cinematic, vertical composition",
        negativePrompt: "text, watermark, logo, blurry, oversaturated",
        styleNotes: "Pembuka gelap dan intim untuk memancing rasa penasaran.",
      },
      {
        sceneNumber: 2,
        prompt:
          "Indonesian highland coffee farm at dawn, thin mist between rows of coffee plants, a farmer in a woven hat picking ripe red coffee cherries, soft golden backlight, cinematic photorealistic, vertical composition",
        negativePrompt: "text, watermark, modern buildings, distorted hands",
        styleNotes: "Cahaya subuh keemasan, nuansa hangat.",
      },
    ],
    videoPrompts: [
      {
        sceneNumber: 1,
        prompt:
          "Slow push-in toward the coffee cup, steam curling upward and drifting, warm light flickers subtly, calm and mysterious atmosphere",
        cameraMovement: "Dolly in pelan",
        subjectMotion: "Uap naik berputar",
        durationSec: 4,
      },
    ],
    voiceOver: null,
    thumbnails: [],
    seo: null,
  };
}
