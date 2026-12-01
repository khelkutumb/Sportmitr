export type Sport = {
  slug: string;
  name: string;
  hindiName: string;
  category: "team" | "individual" | "mixed";
  description: string;
};

export const sports: Sport[] = [
  { slug: "cricket", name: "Cricket", hindiName: "क्रिकेट", category: "team", description: "International and domestic cricket." },
  { slug: "football", name: "Football", hindiName: "फ़ुटबॉल", category: "team", description: "Club, national-team and international football." },
  { slug: "badminton", name: "Badminton", hindiName: "बैडमिंटन", category: "individual", description: "Singles, doubles and team events." },
  { slug: "hockey", name: "Hockey", hindiName: "हॉकी", category: "team", description: "International and domestic field hockey." },
  { slug: "kabaddi", name: "Kabaddi", hindiName: "कबड्डी", category: "team", description: "League and international kabaddi." },
  { slug: "tennis", name: "Tennis", hindiName: "टेनिस", category: "individual", description: "Singles, doubles and team competitions." },
  { slug: "chess", name: "Chess", hindiName: "शतरंज", category: "individual", description: "Classical, rapid, blitz and team chess." },
  { slug: "wrestling", name: "Wrestling", hindiName: "कुश्ती", category: "individual", description: "Freestyle, Greco-Roman and women's wrestling." },
  { slug: "boxing", name: "Boxing", hindiName: "मुक्केबाज़ी", category: "individual", description: "Amateur and professional boxing." },
  { slug: "athletics", name: "Athletics", hindiName: "एथलेटिक्स", category: "individual", description: "Track, field, road and combined events." },
  { slug: "shooting", name: "Shooting", hindiName: "निशानेबाज़ी", category: "individual", description: "Rifle, pistol and shotgun disciplines." },
  { slug: "archery", name: "Archery", hindiName: "तीरंदाज़ी", category: "individual", description: "Recurve, compound and traditional formats." },
  { slug: "table-tennis", name: "Table tennis", hindiName: "टेबल टेनिस", category: "individual", description: "Singles, doubles and team events." },
  { slug: "basketball", name: "Basketball", hindiName: "बास्केटबॉल", category: "team", description: "Club, national and international basketball." },
  { slug: "volleyball", name: "Volleyball", hindiName: "वॉलीबॉल", category: "team", description: "Indoor and beach volleyball." },
  { slug: "swimming", name: "Swimming", hindiName: "तैराकी", category: "individual", description: "Pool and open-water events." },
  { slug: "golf", name: "Golf", hindiName: "गोल्फ़", category: "individual", description: "Tours, championships and player results." },
  { slug: "motorsport", name: "Motorsport", hindiName: "मोटरस्पोर्ट", category: "individual", description: "Circuit racing, rally and other disciplines." },
  { slug: "esports", name: "Esports", hindiName: "ई-स्पोर्ट्स", category: "team", description: "Competitive video-game events and teams." },
  { slug: "rugby", name: "Rugby", hindiName: "रग्बी", category: "team", description: "Rugby union, sevens and league." },
  { slug: "baseball", name: "Baseball", hindiName: "बेसबॉल", category: "team", description: "Professional and international baseball." },
  { slug: "cycling", name: "Cycling", hindiName: "साइक्लिंग", category: "individual", description: "Road, track, mountain bike and BMX." },
  { slug: "weightlifting", name: "Weightlifting", hindiName: "भारोत्तोलन", category: "individual", description: "Olympic weightlifting competitions." },
  { slug: "gymnastics", name: "Gymnastics", hindiName: "जिम्नास्टिक्स", category: "individual", description: "Artistic, rhythmic and other gymnastics disciplines." },
  { slug: "judo", name: "Judo", hindiName: "जूडो", category: "individual", description: "International judo competitions." },
  { slug: "taekwondo", name: "Taekwondo", hindiName: "ताइक्वांडो", category: "individual", description: "Kyorugi and poomsae disciplines." },
  { slug: "rowing", name: "Rowing", hindiName: "रोइंग", category: "individual", description: "Single sculls, sweep and team rowing." },
  { slug: "fencing", name: "Fencing", hindiName: "तलवारबाज़ी", category: "individual", description: "Foil, épée and sabre." },
  { slug: "handball", name: "Handball", hindiName: "हैंडबॉल", category: "team", description: "Indoor and beach handball." },
  { slug: "diving", name: "Diving", hindiName: "डाइविंग", category: "individual", description: "Springboard and platform diving." }
];
