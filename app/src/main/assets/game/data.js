/* ==================== DADDY REVENGE — EXPANDED CAMPAIGN, BOSSES, STORY & ARSENAL ==================== */

window.GAME_DATA = {
  BACKSTORY_PANELS: [
    {
      img: "story/story_bond.jpg",
      badge: "CHAPTER I • THE BOND",
      title: "HIS ONLY FRIEND",
      quote: "“He had no friends in the world. Only his puppy.”"
    },
    {
      img: "story/story_cruelty.jpg",
      badge: "CHAPTER II • THE CRUELTY",
      title: "NO NOISE ALLOWED",
      quote: "“Daddy hated noise. He chained the puppy outside—every single day.”"
    },
    {
      img: "story/story_betrayal.jpg",
      badge: "CHAPTER III • THE BETRAYAL",
      title: "CAUGHT IN THE RAIN",
      quote: "“When the boy tried to free him, Daddy threw the puppy deep into the haunted jungle.”"
    },
    {
      img: "story/story_vow.jpg",
      badge: "CHAPTER IV • THE VOW",
      title: "DADDY REVENGE",
      quote: "“Now the boy will tear down Daddy’s Mafia empire, wipe out his secret laptop, and bring his best friend home.”"
    }
  ],

  ARMORY: [
    {
      id: "dual_plasma",
      slot: "PRIMARY",
      name: "Dual Plasma Pistols",
      icon: "🔫",
      desc: "Twin rapid-fire plasma bolts with crisp knockback."
    },
    {
      id: "cyber_katana",
      slot: "MELEE",
      name: "Cyber Katana",
      icon: "⚔",
      desc: "Huge energy slash waves that vaporize incoming bullets."
    },
    {
      id: "ricochet_chakram",
      slot: "PRIMARY",
      name: "Ricochet Chakram",
      icon: "🌀",
      desc: "Spinning disc that bounces between guards and walls."
    },
    {
      id: "chain_lightning",
      slot: "PRIMARY",
      name: "Chain Lightning Gun",
      icon: "⚡",
      desc: "Arcs high-voltage electricity across up to 4 guards."
    },
    {
      id: "cryo_grenade",
      slot: "GADGET",
      name: "Cryo Freeze Grenade",
      icon: "❄",
      desc: "Freezes bosses, guards, beasts & ghosts solid for 4s."
    },
    {
      id: "auto_drone",
      slot: "PASSIVE",
      name: "Auto-Turret Drone",
      icon: "🛸",
      desc: "Tactical mini-drone orbits the boy and auto-fires."
    },
    {
      id: "plasma_shotgun",
      slot: "PRIMARY",
      name: "Plasma Shotgun",
      icon: "💥",
      desc: "Devastating 5-bolt close-range plasma spread."
    },
    {
      id: "berserk_serum",
      slot: "GADGET",
      name: "Berserk Overdrive Serum",
      icon: "🧪",
      desc: "2× fire rate + speed surge + vampire heal for 8s."
    },
    {
      id: "tactical_smg",
      slot: "PRIMARY",
      name: "Tactical SMG / Mini-Gun",
      icon: "🔥",
      desc: "Blazing stream of glowing tracers, brass casings & punchy recoil."
    },
    {
      id: "burst_blaster",
      slot: "PRIMARY",
      name: "Burst Assault Blaster",
      icon: "🎯",
      desc: "High-velocity 3-round bursts that shred riot shields & armor."
    }
  ],

  DRAFT_UPGRADES: [
    { id: "multishot",         name: "Multishot",           icon: "🔱", desc: "+1 extra parallel shot every volley." },
    { id: "diagonal_shot",     name: "Diagonal Shot",       icon: "⤢",  desc: "Fires two angled flanking bolts." },
    { id: "back_shot",         name: "Back Shot",           icon: "↹",  desc: "Fires a rear shot to stop flankers." },
    { id: "attack_speed",      name: "Attack Speed +25%",   icon: "⏩", desc: "Boosts auto-fire tempo by 25%." },
    { id: "piercing_rounds",   name: "Piercing Rounds",     icon: "➶",  desc: "Shots punch straight through enemies." },
    { id: "explosive_bullets", name: "Explosive Bullets",   icon: "💣", desc: "Hits trigger fiery splash blasts." },
    { id: "crit_damage",       name: "Critical Strike",     icon: "🎯", desc: "+20% crit chance & massive 2.2× damage." },
    { id: "backstab_bonus",    name: "Backstab Bonus",      icon: "🗡", desc: "+65% melee slash damage from behind." },
    { id: "shadow_dash",       name: "Shadow Dash",         icon: "💨", desc: "Move +16% faster & shorter slash CD." },
    { id: "vampire_heal",      name: "Vampire Heal",        icon: "🩸", desc: "Restores +6 HP per enemy defeated." },
    { id: "shield_orb",        name: "Shield Orb",          icon: "🛡", desc: "Auto-refreshing 2.5s shield every 14s." },
    { id: "max_hp_heal",       name: "Max HP + Full Heal",  icon: "✚",  desc: "+35 Max HP and full instant heal." },
    { id: "meteor_stomp",      name: "Meteor Stomp",        icon: "☄",  desc: "Dash-stop & combo slam unleash a golden shockwave!" },
    { id: "mirror_clone",      name: "Mirror Clone",        icon: "🪞", desc: "Spawns a glowing decoy (5s) that explodes." },
    { id: "time_slow",         name: "Time-Slow Bubble",    icon: "⏳", desc: "Slows enemy bullets & bosses to 40% (4s)." },
    { id: "orbit_blades",      name: "Orbiting Blades",     icon: "🌀", desc: "3 Fire/Ice blades slice bullets & foes." },
    { id: "chain_bolt",        name: "Lightning Chain",     icon: "⚡", desc: "Arcs electricity to 4 nearby guards on hit." },
    { id: "magnet_aura",       name: "Magnet Aura",         icon: "🧲", desc: "Massively expands XP & coin pickup range." },
    { id: "blade_inferno",     name: "Blade Inferno",       icon: "🔥", desc: "Adds burning fire trails & DoT to chain slashes." },
    { id: "frost_axe",         name: "Frost Axe Recall",    icon: "🪓", desc: "Throws a spinning icy axe that freezes & returns." },
    { id: "shield_parry",      name: "Shield Slam / Parry", icon: "🛡", desc: "Dashing into enemy bullets reflects them back!" },
    { id: "rage_boost",        name: "Rage Charge Boost",   icon: "😡", desc: "Fills the Spartan Rage bar 2× faster!" },
    { id: "equip_smg",         name: "Mini-Gun Overclock",  icon: "🔫", desc: "Switches to blazing Tactical SMG tracers + brass shells!" },
    { id: "equip_burst",       name: "Burst Blaster Core",  icon: "⚡", desc: "Equips 3-round armor-shredding Burst Assault Blaster!" }
  ],

  LOOP_PERKS: [
    { loop: 2, id: "start_shield",  icon: "🛡", name: "Starting Shield",  desc: "+4s invulnerable shield on every floor start." },
    { loop: 3, id: "puppy_bark",    icon: "🐶", name: "Puppy Spirit Bark", desc: "Spirit bark stuns nearby enemies every 9s." },
    { loop: 4, id: "golden_aura",   icon: "✨", name: "Golden Aura",      desc: "Permanent +15% Crit chance & radiant aura." },
    { loop: 5, id: "endless_power", icon: "👑", name: "Ascended Power",   desc: "+12% damage & +15 Max HP per extra loop!" }
  ],

  PUPPY_MOODS: [
    { min: 1,  img: "story/puppy_sad.jpg",   mood: "SCARED & SHIVERING",     note: "Huddled beneath the cold rain, whimpering for his boy." },
    { min: 2,  img: "story/puppy_sad.jpg",   mood: "LISTENING CLOSELY",      note: "Distant sirens echo across the ridge. He lifts his head." },
    { min: 3,  img: "story/puppy_hope.jpg",  mood: "EARS PERKED UP",         note: "Marco falls! The puppy hears familiar footsteps approaching." },
    { min: 4,  img: "story/puppy_hope.jpg",  mood: "SOFT HOPEFUL BARK",      note: "He paws at the rusted chain, eyes fixed on the northern trail." },
    { min: 5,  img: "story/puppy_hope.jpg",  mood: "GPS SIGNAL LOCKED!",     note: "Daddy’s laptop explodes! The collar tracker blinks green with hope." },
    { min: 6,  img: "story/puppy_hope.jpg",  mood: "TAIL STIRRING",          note: "He catches the boy’s scent drifting through the jungle mist." },
    { min: 7,  img: "story/puppy_hope.jpg",  mood: "WAITING BRAVELY",        note: "He stands tall against the dark shadows—he knows help is close." },
    { min: 8,  img: "story/puppy_happy.jpg", mood: "TAIL WAGGING EXCITEDLY", note: "The Alpha Beast falls! The puppy barks joyfully into the night." },
    { min: 9,  img: "story/puppy_happy.jpg", mood: "PURE EXCITEMENT",        note: "Only one clearing left! He bounces on his paws waiting to leap." },
    { min: 10, img: "story/puppy_happy.jpg", mood: "LEAPING INTO HIS ARMS!", note: "Free at last! Best friends reunited beneath the moon." }
  ],

  CAMPAIGN: [
    {
      level: 1, zone: "compound", biome: "grand_lobby", title: "FLOOR 1 • GRAND LOBBY", subtitle: "Grand Lobby",
      objective: "CLEAR THE SYNDICATE WAVE",
      sceneImg: "story/story_infiltrate.jpg",
      story: "Cream marble gleams under golden chandeliers. Slip past Daddy’s gate patrol!",
      grunts: 5, shotgunners: 1, snipers: 0, brutes: 0, lasers: 1, supplyDrop: null
    },
    {
      level: 2, zone: "compound", biome: "sunset_library", title: "FLOOR 2 • SUNSET LIBRARY", subtitle: "Sunset Library",
      objective: "WIPE OUT THE LIBRARY",
      sceneImg: "story/story_infiltrate.jpg",
      story: "Warm honey wood and glowing amber lamps hide syndicate guards among colorful books!",
      grunts: 5, shotgunners: 2, snipers: 1, brutes: 0, lasers: 2, supplyDrop: "dual_plasma"
    },
    {
      level: 3, zone: "compound", biome: "neon_arcade", title: "FLOOR 3 • NEON ARCADE", subtitle: "Neon Arcade Wing",
      objective: "DEFEAT MARCO — IRON ENFORCER",
      sceneImg: "story/story_infiltrate.jpg",
      story: "Cobalt and magenta neon strips pulse over glossy tiles as Marco charges in!",
      grunts: 4, shotgunners: 2, snipers: 1, brutes: 1, lasers: 2,
      bossType: "boss_marco", bossName: "MARCO — THE IRON ENFORCER",
      supplyDrop: "cyber_katana"
    },
    {
      level: 4, zone: "compound", biome: "conservatory", title: "FLOOR 4 • CONSERVATORY", subtitle: "Royal Conservatory",
      objective: "BREACH THE CONSERVATORY",
      sceneImg: "story/story_infiltrate.jpg",
      story: "Sunlit glasshouse tiles, turquoise fountains, and flowering vines mask sniper lasers!",
      grunts: 6, shotgunners: 2, snipers: 2, brutes: 2, lasers: 3,
      supplyDrop: "chain_lightning"
    },
    {
      level: 5, zone: "compound", biome: "golden_penthouse", title: "FLOOR 5 • GOLDEN PENTHOUSE", subtitle: "Golden Penthouse",
      objective: "DEFEAT WARDEN & WIPE LAPTOP",
      sceneImg: "story/story_laptop.jpg",
      story: "Indigo & gold marble surrounds Daddy’s glowing laptop. Defeat the Warden and lock the GPS!",
      grunts: 4, shotgunners: 1, snipers: 1, brutes: 1, lasers: 2,
      bossType: "boss_warden", bossName: "THE SYNDICATE WARDEN", hasLaptop: true,
      supplyDrop: "plasma_shotgun"
    },
    {
      level: 6, zone: "jungle", biome: "emerald_glade", title: "JUNGLE 6 • EMERALD GLADE", subtitle: "Emerald Glade",
      objective: "SURVIVE THE WOLF PACK",
      sceneImg: "story/story_vow.jpg",
      story: "Mint mossy paths shimmer with golden fireflies as wild wolves prowl the sunlit glade!",
      wolves: 5, snakes: 3, ghosts: 0, traps: 3, supplyDrop: "ricochet_chakram"
    },
    {
      level: 7, zone: "jungle", biome: "autumn_canyon", title: "JUNGLE 7 • AUTUMN CANYON", subtitle: "Autumn Canyon",
      objective: "CROSS AUTUMN CANYON",
      sceneImg: "story/story_betrayal.jpg",
      story: "Burnt-orange trails and turquoise streams wind past fallen amber leaves and traps!",
      wolves: 4, snakes: 4, ghosts: 2, traps: 4, supplyDrop: "cryo_grenade"
    },
    {
      level: 8, zone: "jungle", biome: "crystal_cavern", title: "JUNGLE 8 • CRYSTAL CAVERN", subtitle: "Crystal Cavern",
      objective: "DEFEAT THE ALPHA BEAST",
      sceneImg: "story/story_vow.jpg",
      story: "Amethyst & cyan crystals glow over mineral pools as The Alpha Beast howls!",
      wolves: 4, snakes: 2, ghosts: 2, traps: 4,
      bossType: "boss_alpha", bossName: "THE ALPHA BEAST",
      supplyDrop: "auto_drone"
    },
    {
      level: 9, zone: "jungle", biome: "bio_marsh", title: "JUNGLE 9 • BIOLUM. MARSH", subtitle: "Bioluminescent Marsh",
      objective: "BREAK THROUGH THE MARSH",
      sceneImg: "story/story_infiltrate.jpg",
      story: "Electric teal mushrooms and floating lanterns guide the boy to the final clearing!",
      wolves: 5, snakes: 4, ghosts: 4, traps: 5, supplyDrop: "berserk_serum"
    },
    {
      level: 10, zone: "jungle", biome: "dawn_sanctuary", title: "JUNGLE 10 • DAWN SANCTUARY", subtitle: "Dawn Sanctuary",
      objective: "BANISH THE PHANTOM REAPER",
      sceneImg: "story/story_bond.jpg",
      story: "Radiant sunrise gold & blooming lotus petals surround your puppy. Free him now!",
      wolves: 3, snakes: 2, ghosts: 3, traps: 4,
      bossType: "boss_reaper", bossName: "THE PHANTOM REAPER", hasPuppy: true,
      supplyDrop: null
    }
  ],

  ENDING_SCENES: [
    {
      kicker: "MISSION 10 COMPLETE",
      img: "story/story_bond.jpg",
      avatar: "story/puppy_happy.jpg",
      title: "BEST FRIENDS REUNITED!",
      text: "The boy snaps the heavy iron chain. The little golden puppy leaps straight into his arms, wagging wildly beneath the morning sun."
    },
    {
      kicker: "EPILOGUE • 1 YEAR OF PEACE",
      img: "story/story_bond.jpg",
      avatar: "story/boy_determined.jpg",
      title: "GRANDPARENTS’ COTTAGE",
      text: "They move to the kind grandparents’ cozy home. For one peaceful year, the boy secretly visits his happy dog every single week."
    },
    {
      kicker: "ONE YEAR LATER…",
      img: "story/story_cruelty.jpg",
      avatar: "story/daddy_boss.jpg",
      title: "DADDY FINDS OUT",
      text: "The Mafia Boss traces the destroyed laptop back to his own son. Furious, he locks the boy away inside a distant fortified prison."
    },
    {
      kicker: "POST-CREDITS CLIFFHANGER",
      img: "story/story_vow.jpg",
      avatar: "story/puppy_hope.jpg",
      title: "THE PUPPY’S VOW",
      text: "Staring fiercely into the dark rainy night toward the fortress lights, the puppy prepares to finish what the boy started.",
      cliffhanger: true
    }
  ]
};
