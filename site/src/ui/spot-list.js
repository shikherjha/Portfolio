// Every dot: what it is called, what it does, and what it sits on.
// kind: go = travel there, info = open a card, egg = a secret.
// on: an object in the model, or a point [x, y, z] where there is no single object.
const spot = (label, kind, what, on) => ({label, kind, what, on});

export const SPOTS = {
  roofs: [
    spot('This guy', 'info', 'me', 'char_final'),
    spot('My room', 'go', 'room', [1.5, 14.2, 0.1]),
    spot('Ride the Metro', 'go', 'metro', 'metro.002'),
    spot('Signal', 'info', 'signal', 'hoardbulb_Sig_1'),
    spot('storeOS', 'info', 'storeos', 'sos_OS'),
    spot('Samora', 'info', 'samora', 'f_booth.001'),
    spot('Bedsheet cinema', 'info', 'films', 'cin_screen'),
    spot('His paper', 'info', 'resume', 'f_uncle.001'),
    spot('Cow', 'egg', 'cow', 'f_cow.001'),
    spot('Poha', 'egg', 'poha', 'f_pohacart.001'),
    spot('Dog', 'egg', 'dog', 'f_dog.001'),
  ],
  room: [
    spot('The scoreboard', 'info', 'standings', [3.35, 1.165, -3.64]),
    spot('Side projects', 'info', 'projects', [3.1, 0.755, -4.365]),
    spot('Bhavya', 'egg', 'bhavya', 'r_bhavya.001'),
    spot('Bottles', 'egg', 'bottles', 'r_bottles2.001'),
    spot('Wallpaper', 'egg', 'poster', 'poster_fckem'),
    spot('Cake', 'egg', 'cake', 'r_wenger.001'),
    spot('Lily', 'egg', 'lily', 'r_lily.001'),
    spot('Hacker Cup T-shirt', 'egg', 'tee', [2.36, 0.76, -3.64]),
    spot('AC', 'egg', 'ac', [3.1, 2.08, -4.37]),
    spot('Wardrobe', 'egg', 'wardrobe', 'r_wardrobe.001'),
    spot('Fan', 'egg', 'fan', 'r_fan.001'),
    spot('Basket', 'egg', 'basket', 'r_basket.001'),
    spot('Headphones', 'egg', 'headset', 'r_headset.001'),
    spot('Bouquet', 'egg', 'bouquet', 'r_bouquet.001'),
    spot('Poster', 'egg', 'p_summer', 'poster_summer500'),
    spot('Poster', 'egg', 'p_reverie', 'poster_reverie'),
    spot('Poster', 'egg', 'p_blue', 'poster_bluepainting'),
    spot('Poster', 'egg', 'p_obsession', 'poster_obsession'),
    spot('Poster', 'egg', 'p_city', 'poster_cityneedsme'),
    spot('Poster', 'egg', 'p_remember', 'poster_remember'),
    spot('Poster', 'egg', 'p_satisfy', 'poster_satisfy'),
    spot('Nahin Milta', 'egg', 'p_lyric', 'poster_lyric'),
  ],
  metro: [
    spot('Route map', 'info', 'route', 'print_route_0a'),
    spot('Next station', 'egg', 'm_led', 'print_led_1b'),
    spot('storeOS', 'info', 'storeos', 'print_ad_storeos'),
    spot('Signal', 'info', 'signal', 'print_ad_signal'),
    spot('Samora', 'info', 'samora', 'print_ad_samora'),
    spot('Hiring?', 'info', 'me', 'print_ad_hiring'),
    spot('Extinguisher', 'egg', 'm_fire', 'ext_body'),
    spot('Alarm', 'egg', 'm_alarm', 'alarm_box'),
    spot('Mind the gap', 'egg', 'm_gap', 'gap_0b'),
    spot('Ladies seat', 'egg', 'm_ladies', 'print_sign_ladies_1a'),
    spot('Reserved', 'egg', 'm_senior', 'print_sign_senior_0b'),
    spot('Talk to virtual me', 'info', 'virtual', 'sh_call'),
    spot('Building', 'info', 'storeos', 'sh_hyb'),
    spot('Asleep', 'egg', 'm_slp', 'sh_slp'),
    spot('Snacking', 'egg', 'm_eat', 'sh_eat'),
    spot('Strap', 'egg', 'm_strap', 'sh_strap'),
    spot('Door', 'egg', 'm_door', 'sh_door'),
  ],
};

/** The lines for the fittings of the coach. The other secrets are in content.js. */
export const COACH_SECRETS = {
  m_led: "That board has said 'Next station: Amazon' for weeks. It isn't wrong.",
  m_fire: "Fire extinguisher. Doesn't work on prod. I've checked.",
  m_alarm:
    'I once got off and left my whole bag on the Metro, on my way back from home. This is the button I needed.',
  m_gap: 'Mind the gap. The one between what I have and what I want.',
  m_ladies: 'Ladies only. Whoever from our group sits here gets photographed. No exceptions.',
  m_senior: "Reserved for senior citizens. I'm 23. My back isn't.",
};
