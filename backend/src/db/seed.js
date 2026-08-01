const bcrypt = require('bcryptjs');

async function runSeed(db) {
  const adminHash   = bcrypt.hashSync('admin123', 10);
  const billingHash = bcrypt.hashSync('bill123',  10);

  await db.transaction(async (tx) => {
    await tx.prepare(`INSERT INTO users (username, role, password_hash) VALUES ($1, $2, $3) ON CONFLICT (username) DO NOTHING`).run('admin', 'admin', adminHash);
    await tx.prepare(`INSERT INTO users (username, role, password_hash) VALUES ($1, $2, $3) ON CONFLICT (username) DO NOTHING`).run('billing', 'billing', billingHash);
  });

  const items = [
    { canonical_name:'बटाटा',           base_unit:'kg',    unit_rate:25,  unit_conversions:{},           aliases:['batata','bataata','aloo','alu','potato','aaloo','आलू'] },
    { canonical_name:'कांदा',              base_unit:'kg',    unit_rate:30,  unit_conversions:{},           aliases:['kanda','pyaj','pyaaz','dungri','onion','dungari','प्याज'] },
    { canonical_name:'टोमॅटो',           base_unit:'kg',    unit_rate:40,  unit_conversions:{},           aliases:['tamatar','tomato','tomatoe','tometo','टमाटर','टमाटो'] },
    { canonical_name:'तांदूळ',              base_unit:'kg',    unit_rate:55,  unit_conversions:{bag:50},     aliases:['tandul','chawal','bhat','rice','tandool','chaawal','तांदुळ','चावल','भात'] },
    { canonical_name:'गहू',              base_unit:'kg',    unit_rate:32,  unit_conversions:{bag:50},     aliases:['godhu','gehun','gehu','wheat','godhi','gahu','गहु','गेहू'] },
    { canonical_name:'गव्हाचे पीठ',         base_unit:'kg',    unit_rate:38,  unit_conversions:{},           aliases:['atta','aata','wheat flour','godhacha aata','आटा','पीठ'] },
    { canonical_name:'साखर',             base_unit:'kg',    unit_rate:42,  unit_conversions:{},           aliases:['sakhar','chini','sugar','sakar','shakkar','चीनी','शक्कर'] },
    { canonical_name:'मीठ',                base_unit:'kg',    unit_rate:20,  unit_conversions:{packet:1},   aliases:['mith','namak','salt','meetha','meeth','नमक'] },
    { canonical_name:'शेंगदाणा तेल',  base_unit:'litre', unit_rate:165, unit_conversions:{tin:15}, aliases:['shengdana tel','groundnut oil','moongphali tel','shenga tel','peanut oil','शेंगदाणा','मूंगफली तेल'] },
    { canonical_name:'सूर्यफूल तेल',  base_unit:'litre', unit_rate:140, unit_conversions:{tin:15}, aliases:['sunflower tel','sunflower oil','refined tel','sunflower','surajmukhi tel','सनफ्लॉवर तेल','सनफ्लॉवर'] },
    { canonical_name:'सोयाबीन तेल',    base_unit:'litre', unit_rate:130, unit_conversions:{tin:15},     aliases:['soya tel','soyabean tel','soyabean oil','soya oil','soy oil','सोया तेल'] },
    { canonical_name:'तूर डाळ',       base_unit:'kg',    unit_rate:120, unit_conversions:{},           aliases:['tur dal','tur','arhar dal','arhar','toor dal','toor','turichi dal','तुरीची डाळ','अरहर डाळ'] },
    { canonical_name:'हरभरा डाळ', base_unit:'kg',    unit_rate:90,  unit_conversions:{},           aliases:['chana dal','chana','harbhara dal','split chickpea','harbhara','चणा डाळ','चण्याची डाळ','हरभरा'] },
    { canonical_name:'मूग डाळ',     base_unit:'kg',    unit_rate:110, unit_conversions:{},           aliases:['moong dal','moong','mung dal','mung','green gram','mugachi dal','मुगाची डाळ','मूग'] },
    { canonical_name:'उडीद डाळ',      base_unit:'kg',    unit_rate:100, unit_conversions:{},           aliases:['udid dal','udid','urad dal','urad','black gram','udidachi dal','उडदाची डाळ','उडीद','उरद डाळ'] },
    { canonical_name:'मसूर डाळ',    base_unit:'kg',    unit_rate:95,  unit_conversions:{},           aliases:['masoor dal','masoor','red lentil','lal dal','masurachi dal','मसुराची डाळ','मसूर'] },
    { canonical_name:'बेसन',         base_unit:'kg',    unit_rate:65,  unit_conversions:{},           aliases:['besan','chana peeth','harbhara peeth','gram flour','chickpea flour','हरभरा पीठ','चणा पीठ'] },
    { canonical_name:'मैदा',  base_unit:'kg',    unit_rate:35,  unit_conversions:{},           aliases:['maida','all purpose flour','refined flour','maiada'] },
    { canonical_name:'रवा',            base_unit:'kg',    unit_rate:40,  unit_conversions:{},           aliases:['rava','rawa','sooji','suji','semolina','rawaa','सूजी'] },
    { canonical_name:'पोहे',      base_unit:'kg',    unit_rate:48,  unit_conversions:{},           aliases:['poha','pohye','beaten rice','flattened rice','pohaa','पोहा'] },
    { canonical_name:'साबुदाणा',         base_unit:'kg',    unit_rate:90,  unit_conversions:{},           aliases:['sabudana','sago','sagudana','tapioca','saboodana','साबुदाना'] },
    { canonical_name:'हळद',    base_unit:'kg',    unit_rate:180, unit_conversions:{packet:0.1}, aliases:['halad','haldi','turmeric','turmeric powder','haladi','हल्दी'] },
    { canonical_name:'लाल तिखट',    base_unit:'kg',    unit_rate:200, unit_conversions:{packet:0.1}, aliases:['lal mirchi','mirchi powder','red chilli','chilli powder','tikhat','laal mirchi','मिरची पावडर','लाल मिरची'] },
    { canonical_name:'धने पावडर',   base_unit:'kg',    unit_rate:160, unit_conversions:{packet:0.1}, aliases:['dhane powder','dhaniya powder','coriander powder','dhana','kothimbir','धना पावडर','धनिया पावडर'] },
    { canonical_name:'जिरे',        base_unit:'kg',    unit_rate:280, unit_conversions:{},           aliases:['jeera','jire','cumin','cumin seeds','jirem','जीरा'] },
    { canonical_name:'मोहरी',     base_unit:'kg',    unit_rate:120, unit_conversions:{},           aliases:['mohori','rai','sarson','mustard','mustard seeds','mohari','राई','सरसो'] },
    { canonical_name:'चहा',                base_unit:'kg',    unit_rate:450, unit_conversions:{packet:0.25},aliases:['chai','chaha','tea','chaai','chaaha','चाय'] },
    { canonical_name:'राजमा',       base_unit:'kg',    unit_rate:130, unit_conversions:{},           aliases:['rajma','kidney beans','red rajma','rajmaa'] },
    { canonical_name:'वॉशिंग पावडर', base_unit:'kg',    unit_rate:75,  unit_conversions:{packet:1},   aliases:['washing powder','detergent','kapde dhuvane','dhuvane powder','surf','tide','ariel','कपडे धुण्याची पावडर','सर्फ','निर्मा'] },
    { canonical_name:'साबण',               base_unit:'piece', unit_rate:25,  unit_conversions:{dozen:12},   aliases:['sabun','soap','bathing soap','lux','dove','साबुन'] },
  ];

  await db.transaction(async (tx) => {
    for (const item of items) {
      const { lastInsertRowid: itemId } = await tx.prepare(
        `INSERT INTO items (canonical_name, base_unit, unit_rate, unit_conversions, active) VALUES ($1, $2, $3, $4, 1) RETURNING item_id`
      ).run(item.canonical_name, item.base_unit, item.unit_rate, JSON.stringify(item.unit_conversions));

      for (const alias of item.aliases) {
        await tx.prepare(`INSERT INTO item_aliases (item_id, alias) VALUES ($1, $2)`).run(itemId, alias.toLowerCase().trim());
      }
    }
  });

  console.log(`✅  Seeded ${items.length} items, 2 users.`);
  console.log('    admin / admin123  |  billing / bill123');
}

module.exports = { runSeed };
