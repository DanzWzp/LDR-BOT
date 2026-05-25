import type { MiddlewareFn } from 'grammy';
import type { MyContext, TranslateParams } from '../context';
import type { Language } from '../config/constants';
import { mdToHtml } from '../utils/format';

type Dict = Record<string, string>;

const id: Dict = {
  // ---- common ----
  'common.error': 'Aduh, ada yang error di sisi kami. Coba lagi sebentar ya. ð',
  'common.paired_required':
    'Kamu belum terhubung dengan pasangan. Kirim /start dulu untuk pairing ya. ð',
  'common.cancelled': 'Oke, dibatalkan.',
  'common.cancel_btn': 'â Batal',
  'common.back_btn': 'â¬ï¸ Kembali',
  'common.done': 'Selesai! â',
  'common.skip_btn': 'Lewati â­ï¸',
  'common.not_understood': 'Maaf, aku belum paham. Coba gunakan menu atau ketik /help.',

  // ---- help ----
  'help.text':
    'â¤ï¸ *LoveSync* â teman LDR kalian.\n\n' +
    '/status â status pasangan (waktu, cuaca, aktivitas)\n' +
    '/diary â jurnal bersama\n' +
    '/miss â hitung rindu & milestone\n' +
    '/datenight â ide kencan virtual\n' +
    '/letter â surat terjadwal\n' +
    '/questions â game pertanyaan dalam\n' +
    '/mood â berbagi suasana hati\n' +
    '/timer â timer aktivitas sinkron\n' +
    '/promise â janji & goals berdua\n' +
    '/settings â pengaturan & hapus data\n' +
    '/help â bantuan ini' +
    '\n\nâ¨ Dibuat oleh *Aksara Ramadan* â https://github.com/DanzWzp',

  // ---- pairing ----
  'pairing.welcome':
    'Halo! ð Selamat datang di *LoveSync*, bot untuk pasangan LDR.\n\nUntuk mulai, hubungkan akunmu dengan pasangan:\n\nâ¨ Dibuat oleh *Aksara Ramadan* â https://github.com/DanzWzp',
  'pairing.generate_btn': 'ð Buat kode',
  'pairing.enter_btn': 'âï¸ Masukkan kode pasangan',
  'pairing.code_generated':
    'Ini kode pairing-mu (berlaku {minutes} menit):\n\n`{code}`\n\nKirim kode ini ke pasanganmu. Minta dia buka bot ini, pilih *Masukkan kode pasangan*, lalu ketik kodenya.',
  'pairing.copy_btn': 'ð Salin kode',
  'pairing.enter_prompt': 'Ketik kode 6 karakter dari pasanganmu:',
  'pairing.invalid_code': 'Kode tidak ditemukan. Pastikan benar dan belum kedaluwarsa ya.',
  'pairing.expired_code': 'Kode itu sudah kedaluwarsa. Minta pasangan buat kode baru.',
  'pairing.self_code': 'Itu kodemu sendiri. ð Minta kode dari pasanganmu ya.',
  'pairing.already_paired': 'Kamu sudah terhubung dengan pasangan. â¤ï¸',
  'pairing.partner_busy': 'Pasangan pemilik kode ini sudah terhubung dengan orang lain.',
  'pairing.success': 'Berhasil terhubung dengan *{partner}*! ð Sekarang lengkapi profil kalian.',

  // ---- onboarding ----
  'onboarding.ask_name': 'Siapa nama panggilanmu? (yang akan dilihat pasangan)',
  'onboarding.ask_timezone':
    'Apa zona waktumu? Contoh: `Asia/Jakarta`, `Asia/Makassar`, `Europe/London`.\n(Daftar lengkap: nama IANA timezone)',
  'onboarding.ask_city': 'Kota tempat tinggalmu? (untuk cuaca di /status)',
  'onboarding.ask_anniversary':
    'Tanggal jadian / anniversary kalian? Format: `YYYY-MM-DD` (mis. 2023-02-14).',
  'onboarding.invalid_timezone':
    'Zona waktu itu tidak dikenal. Pakai format IANA seperti `Asia/Jakarta`.',
  'onboarding.invalid_date': 'Format tanggal salah. Pakai `YYYY-MM-DD`, contoh 2023-02-14.',
  'onboarding.city_saved': 'Siap, kota tersimpan. ð',
  'onboarding.complete':
    'Profil lengkap! ð\n\nSemua fitur sudah aktif. Coba /status untuk lihat pasanganmu, atau /help untuk daftar fitur.',
  'onboarding.start_btn': 'âï¸ Lengkapi profil',

  // ---- status (feature 1) ----
  'status.title': 'ð *Status {name}*',
  'status.local_time': 'ð {time} ({zone})',
  'status.weather': 'ð¤ï¸ {temp}Â°C, {desc}',
  'status.activity': 'ð¬ {activity}',
  'status.mood': '{emoji} Mood: {label}',
  'status.no_weather': 'ð¤ï¸ Cuaca belum tersedia',
  'status.no_activity': 'ð¬ Belum set aktivitas',
  'status.no_mood': 'Belum berbagi mood hari ini',
  'status.last_update': 'â Terakhir update aktivitas: {when}',
  'status.set_activity_btn': 'âï¸ Set aktivitasku',
  'status.set_activity_prompt': 'Lagi ngapain sekarang? Kirim teks singkat (mis. "lagi ngopi â").',
  'status.activity_saved': 'Aktivitas diperbarui: {activity}',
  'status.partner_no_profile': 'Pasanganmu belum melengkapi profil (zona waktu/kota).',

  // ---- diary (feature 2) ----
  'diary.menu': 'ð *CoupleDiary* â jurnal kalian berdua. Pilih:',
  'diary.write_btn': 'âï¸ Tulis entri',
  'diary.today_btn': 'ð Hari ini',
  'diary.memory_btn': 'ð¸ Kenangan',
  'diary.write_prompt':
    'Kirim entri hari ini: bisa *teks*, *foto* (dengan/atau tanpa caption), atau *voice note*.',
  'diary.saved': 'Entri tersimpan. â¤ï¸',
  'diary.saved_no_storage':
    'Catatan teks tersimpan. (Foto/voice butuh Supabase Storage yang belum dikonfigurasi.)',
  'diary.today_empty': 'Belum ada entri hari ini. Jadilah yang pertama dengan âï¸ Tulis entri.',
  'diary.today_title': 'ð *Diary hari ini*',
  'diary.memory_none': 'Belum ada kenangan lama untuk ditampilkan. Tulis terus ya!',
  'diary.memory_title': 'ð¸ *Kenangan dari {when}*',
  'diary.entry_line': '*{author}* ({time}): {content}',
  'diary.media_photo': '[ð· foto]',
  'diary.media_voice': '[ð¤ voice note]',
  'diary.reminder':
    'ð Belum ada entri diary hari ini. Ceritakan satu hal kecil yang terjadi hari ini ke {partner} yuk: /diary',

  // ---- missyou (feature 3) ----
  'miss.title': 'ð *MissYouMeter*',
  'miss.days_ldr': 'ð Sudah *{days}* hari menjalani LDR',
  'miss.countdown': 'â³ *{days}* hari lagi sampai ketemu ({date})',
  'miss.countdown_today': 'ð¥³ Hari ini hari ketemuan! Peluk erat-erat ya!',
  'miss.no_meetup': 'â³ Belum ada tanggal ketemu. Set dengan /miss setmeetup',
  'miss.stats_title': 'ð *Statistik kalian*',
  'miss.stat_diary': 'ð {count} entri diary',
  'miss.stat_questions': 'â {count} pertanyaan dijawab',
  'miss.stat_moods': '{emoji} {count} mood dibagikan',
  'miss.set_meetup_btn': 'ð Set tanggal ketemu',
  'miss.set_meetup_prompt': 'Kirim tanggal ketemuan berikutnya: `YYYY-MM-DD`.',
  'miss.meetup_saved': 'Tanggal ketemu tersimpan: {date}. Mulai hitung mundur! ð',
  'miss.invalid_date': 'Format tanggal salah. Pakai `YYYY-MM-DD`, contoh 2025-12-31.',
  'miss.milestone':
    'ð *MILESTONE!* ð\nKalian sudah bersama *{days}* hari! Selamat ya, perjalanan yang luar biasa. â¤ï¸',

  // ---- datenight (feature 4) ----
  'datenight.menu': 'ð¬ *DateNight* â mau ngapain bareng malam ini?',
  'datenight.movie_btn': 'ð¿ Nonton bareng',
  'datenight.music_btn': 'ðµ Dengar lagu',
  'datenight.cook_btn': 'ð³ Masak bareng',
  'datenight.game_btn': 'ð® Main game',
  'datenight.movie_title': 'ð¿ *Saran nonton*',
  'datenight.movie_line': '*{title}* ({year}) â {genre}\n_{note}_',
  'datenight.movie_watchparty':
    'Nonton bareng pakai *Teleparty* (Netflix/Disney+) atau *Rave* (rave.io). Mulai bareng, sync otomatis. ð¿',
  'datenight.music_none':
    'Belum ada playlist bersama. Buat playlist kolaboratif di Spotify, lalu simpan dengan /datenight setplaylist <url>.',
  'datenight.music_has': 'ðµ Playlist kalian:\n{url}',
  'datenight.playlist_saved': 'Playlist tersimpan! Selamat mendengarkan bareng. ðµ',
  'datenight.playlist_prompt': 'Kirim URL playlist Spotify bersama kalian.',
  'datenight.cook_title': 'ð³ *Resep buat dimasak bareng*',
  'datenight.cook_line': '*{name}* (â±ï¸ {time})\n\n*Bahan:*\n{ingredients}\n\n*Langkah:*\n{steps}',
  'datenight.game_title': 'ð® *Game 2 pemain*',
  'datenight.game_line': '*{name}* â {desc}\n{url}',
  'datenight.again_btn': 'ð Lagi',

  // ---- letters (feature 5) ----
  'letter.menu': 'ð *LoveLetter* â surat untuk dibuka di masa depan.',
  'letter.new_btn': 'âï¸ Tulis surat',
  'letter.pending_btn': 'ð® Terjadwal',
  'letter.received_btn': 'ð¬ Diterima',
  'letter.content_prompt': 'Tulis isi suratmu untuk pasanganmu:',
  'letter.choose_when': 'Kapan surat ini dikirim? Pilih cepat atau ketik tanggal:',
  'letter.preset_tomorrow': 'â­ï¸ Besok',
  'letter.preset_week': 'ð 1 minggu',
  'letter.preset_month': 'ð 1 bulan',
  'letter.preset_anniv': 'ð Anniversary',
  'letter.preset_custom': 'âï¸ Ketik tanggal',
  'letter.ask_date': 'Kirim tanggal pengiriman: `YYYY-MM-DD`:',
  'letter.invalid_date': 'Format tanggal salah. Pakai `YYYY-MM-DD`.',
  'letter.date_past': 'Tanggalnya sudah lewat. Pilih tanggal di masa depan ya.',
  'letter.scheduled': 'Suratmu dijadwalkan terkirim pada *{date}*. ð',
  'letter.pending_empty': 'Belum ada surat terjadwal.',
  'letter.pending_title': 'ð® *Surat terjadwal* (isi disembunyikan sampai terkirim)',
  'letter.pending_line': 'â¢ Untuk {recipient}, terkirim *{date}*',
  'letter.received_empty': 'Belum ada surat yang diterima. Sabar ya, mungkin sedang dalam perjalanan. ð',
  'letter.received_title': 'ð¬ *Surat untukmu*',
  'letter.received_line': 'Dari *{author}* ({date}):\n{content}',
  'letter.delivered':
    'ð *Sebuah surat untukmu telah tiba!* Dari {author}:\n\n{content}',

  // ---- questions (feature 6) ----
  'questions.menu': 'â *36 Questions* & deck lainnya. Satu pertanyaan per 24 jam, biar dalam. â¨',
  'questions.start_btn': 'â¶ï¸ Mulai / lanjut',
  'questions.deck_aaron': 'ð 36 Questions (Aron)',
  'questions.deck_deep': 'ð­ Deep Talk',
  'questions.deck_future': 'ð® Masa Depan',
  'questions.deck_fantasy': 'â¨ Fantasi',
  'questions.choose_deck': 'Pilih deck:',
  'questions.cooldown': 'â³ Pelan-pelan ya. Pertanyaan berikutnya bisa dibuka dalam {hours} jam lagi.',
  'questions.deck_done': 'Kalian sudah menyelesaikan deck ini! ð Coba deck lain ya.',
  'questions.prompt': 'â *Pertanyaan #{number}* ({deck})\n\n{question}\n\nKetik jawabanmu (privat dulu):',
  'questions.answered_waiting':
    'Jawabanmu tersimpan. Menunggu {partner} menjawab dulu sebelum saling lihat. ð',
  'questions.already_answered': 'Kamu sudah menjawab pertanyaan ini. Menunggu pasanganmu.',
  'questions.reveal_title': 'â¨ *Pertanyaan #{number}*\n_{question}_',
  'questions.reveal_line': '*{name}*: {answer}',
  'questions.both_done': 'Kalian berdua sudah menjawab! Ini jawabannya ð',
  'questions.answer_btn': 'âï¸ Jawab',
  'questions.partner_started':
    'â¨ {name} mengajak main *36 Questions*! Tap untuk menjawab pertanyaan yang sama.',

  // ---- mood (feature 7) ----
  'mood.prompt': 'Lagi gimana perasaanmu? Pilih:',
  'mood.note_prompt': 'Mau tambahkan catatan? Kirim teks, atau /skip untuk lewati.',
  'mood.saved': '{emoji} Mood tersimpan. Terima kasih sudah berbagi. â¤ï¸',
  'mood.partner_notified': 'Aku kasih tahu pasanganmu juga ya.',
  'mood.partner_down':
    '{emoji} *{name}* sedang merasa kurang baik{note}. Mungkin dia butuh kamu sekarang.\n\nð¡ {suggestion}',
  'mood.history_title': 'ð *Mood 30 hari terakhir*',
  'mood.history_empty': 'Belum ada catatan mood.',
  'mood.history_btn': 'ð History',
  'mood.note_label': ' (catatan: "{note}")',
  'mood.scale.1': 'sangat berat',
  'mood.scale.2': 'kurang baik',
  'mood.scale.3': 'biasa aja',
  'mood.scale.4': 'cukup baik',
  'mood.scale.5': 'bahagia',

  // ---- timer (feature 8) ----
  'timer.menu': 'â±ï¸ *TogetherTimer* â lakukan aktivitas bareng walau jauh.',
  'timer.type_sleep': 'ð´ Tidur',
  'timer.type_workout': 'ðª Workout',
  'timer.type_study': 'ð Belajar (Pomodoro)',
  'timer.type_meal': 'ð½ï¸ Makan',
  'timer.choose_duration': 'Berapa lama? (menit)',
  'timer.invited':
    'â±ï¸ *{name}* memulai *{activity}* selama {minutes} menit. Mau gabung?',
  'timer.join_btn': 'ð Gabung',
  'timer.started_solo': 'Timer {activity} dimulai untuk {minutes} menit. Pasanganmu sudah diberi tahu. â±ï¸',
  'timer.partner_joined': '{name} ikut gabung! Kalian mulai bareng sekarang. â¤ï¸',
  'timer.you_joined': 'Kamu gabung ke {activity} bersama {name}. Mulai! ð',
  'timer.done': 'â° Waktu *{activity}* habis! ({minutes} menit)',
  'timer.pomodoro_work': 'ð *Fokus!* Sesi belajar {minutes} menit dimulai.',
  'timer.pomodoro_break': 'â *Istirahat* {minutes} menit. Regangkan badan ya.',
  'timer.sleep_noise':
    'ð´ Selamat tidur. White noise: https://www.youtube.com/watch?v=DWcJFNfaw9c',
  'timer.expired': 'Timer ini sudah tidak aktif.',

  // ---- promises (feature 9) ----
  'promise.menu': 'ð¤ *PromiseKeeper* â janji & goals kalian berdua.',
  'promise.add_btn': 'â Tambah janji',
  'promise.list_btn': 'ð List',
  'promise.title_prompt': 'Apa judul janji/goal-nya?',
  'promise.desc_prompt': 'Deskripsi singkat? Kirim teks, atau /skip untuk lewati.',
  'promise.target_prompt': 'Target tanggal? Format `YYYY-MM-DD`, atau /skip.',
  'promise.added': 'Janji *{title}* dibuat! ð¤',
  'promise.list_empty': 'Belum ada janji aktif. Tambah dengan â Tambah janji.',
  'promise.list_title': 'ð¤ *Janji & goals*',
  'promise.list_line': '*#{id}* {title}\n{bar} {progress}%{target}',
  'promise.target_suffix': ' â¢ ð¯ {date}',
  'promise.update_usage': 'Pakai: `/promise update <id> <0-100>`',
  'promise.update_notfound': 'Janji dengan id itu tidak ditemukan.',
  'promise.updated': 'Progress *{title}* sekarang {progress}%. {bar}',
  'promise.completed':
    'ð *JANJI TERPENUHI!* ð\n"{title}" sudah 100%! Kalian hebat. Rayakan ya! â¤ï¸',
  'promise.reminder':
    'ð Pengingat mingguan â janji yang masih berjalan:\n{list}\nSemangat ya berdua! ð¤',

  // ---- settings ----
  'settings.menu': 'âï¸ *Pengaturan*',
  'settings.lang_btn': 'ð English',
  'settings.lang_changed': 'Bahasa diubah ke Indonesia. ð®ð©',
  'settings.delete_btn': 'ðï¸ Hapus semua dataku',
  'settings.delete_confirm':
    'â ï¸ Ini akan menghapus *semua* data kalian (diary, surat, jawaban, dll) secara permanen. Yakin?',
  'settings.delete_yes': 'Ya, hapus semuanya',
  'settings.deleted': 'Semua data kalian telah dihapus. Terima kasih sudah memakai LoveSync. ð',
};

const en: Dict = {
  'common.error': 'Oops, something went wrong on our side. Please try again. ð',
  'common.paired_required': "You're not linked with a partner yet. Send /start to pair first. ð",
  'common.cancelled': 'Okay, cancelled.',
  'common.cancel_btn': 'â Cancel',
  'common.back_btn': 'â¬ï¸ Back',
  'common.done': 'Done! â',
  'common.skip_btn': 'Skip â­ï¸',
  'common.not_understood': "Sorry, I didn't get that. Use the menu or type /help.",

  'help.text':
    'â¤ï¸ *LoveSync* â your LDR companion.\n\n' +
    '/status â partner status (time, weather, activity)\n' +
    '/diary â shared journal\n' +
    '/miss â countdown & milestones\n' +
    '/datenight â virtual date ideas\n' +
    '/letter â scheduled letters\n' +
    '/questions â deep questions game\n' +
    '/mood â share your mood\n' +
    '/timer â synced activity timer\n' +
    '/promise â promises & goals\n' +
    '/settings â settings & delete data\n' +
    '/help â this help' +
    '\n\nâ¨ Made by *Aksara Ramadan* â https://github.com/DanzWzp',

  'pairing.welcome':
    'Hi! ð Welcome to *LoveSync*, a bot for long-distance couples.\n\nTo begin, link your account with your partner:\n\nâ¨ Made by *Aksara Ramadan* â https://github.com/DanzWzp',
  'pairing.generate_btn': 'ð Generate code',
  'pairing.enter_btn': "âï¸ Enter partner's code",
  'pairing.code_generated':
    'Here is your pairing code (valid {minutes} minutes):\n\n`{code}`\n\nSend it to your partner. Ask them to open this bot, pick *Enter partner\'s code*, and type it.',
  'pairing.copy_btn': 'ð Copy code',
  'pairing.enter_prompt': "Type the 6-character code from your partner:",
  'pairing.invalid_code': "Code not found. Make sure it's correct and not expired.",
  'pairing.expired_code': 'That code has expired. Ask your partner for a new one.',
  'pairing.self_code': "That's your own code. ð Ask your partner for theirs.",
  'pairing.already_paired': "You're already linked with a partner. â¤ï¸",
  'pairing.partner_busy': "This code's owner is already linked with someone else.",
  'pairing.success': 'Linked with *{partner}*! ð Now complete your profiles.',

  'onboarding.ask_name': "What's your nickname? (your partner will see it)",
  'onboarding.ask_timezone':
    'What is your timezone? e.g. `Asia/Jakarta`, `Europe/London`. (IANA timezone name)',
  'onboarding.ask_city': 'Which city do you live in? (for weather in /status)',
  'onboarding.ask_anniversary': 'Your anniversary date? Format: `YYYY-MM-DD` (e.g. 2023-02-14).',
  'onboarding.invalid_timezone': 'Unknown timezone. Use an IANA name like `Asia/Jakarta`.',
  'onboarding.invalid_date': 'Wrong date format. Use `YYYY-MM-DD`, e.g. 2023-02-14.',
  'onboarding.city_saved': 'Got it, city saved. ð',
  'onboarding.complete':
    'Profile complete! ð\n\nAll features are active. Try /status to see your partner, or /help.',
  'onboarding.start_btn': 'âï¸ Complete profile',

  'status.title': 'ð *{name}\'s status*',
  'status.local_time': 'ð {time} ({zone})',
  'status.weather': 'ð¤ï¸ {temp}Â°C, {desc}',
  'status.activity': 'ð¬ {activity}',
  'status.mood': '{emoji} Mood: {label}',
  'status.no_weather': 'ð¤ï¸ Weather unavailable',
  'status.no_activity': 'ð¬ No activity set',
  'status.no_mood': 'No mood shared yet today',
  'status.last_update': 'â Activity updated: {when}',
  'status.set_activity_btn': 'âï¸ Set my activity',
  'status.set_activity_prompt': 'What are you up to? Send a short text (e.g. "having coffee â").',
  'status.activity_saved': 'Activity updated: {activity}',
  'status.partner_no_profile': "Your partner hasn't completed their profile (timezone/city).",

  'diary.menu': 'ð *CoupleDiary* â your shared journal. Choose:',
  'diary.write_btn': 'âï¸ Write entry',
  'diary.today_btn': 'ð Today',
  'diary.memory_btn': 'ð¸ Memory',
  'diary.write_prompt': 'Send today\'s entry: *text*, a *photo* (with/without caption), or a *voice note*.',
  'diary.saved': 'Entry saved. â¤ï¸',
  'diary.saved_no_storage':
    'Text note saved. (Photo/voice needs Supabase Storage, which is not configured.)',
  'diary.today_empty': 'No entries today yet. Be first with âï¸ Write entry.',
  'diary.today_title': 'ð *Today\'s diary*',
  'diary.memory_none': 'No old memories to show yet. Keep writing!',
  'diary.memory_title': 'ð¸ *Memory from {when}*',
  'diary.entry_line': '*{author}* ({time}): {content}',
  'diary.media_photo': '[ð· photo]',
  'diary.media_voice': '[ð¤ voice note]',
  'diary.reminder': 'ð No diary entry today. Tell {partner} one little thing about your day: /diary',

  'miss.title': 'ð *MissYouMeter*',
  'miss.days_ldr': 'ð *{days}* days of LDR so far',
  'miss.countdown': 'â³ *{days}* days until you meet ({date})',
  'miss.countdown_today': "ð¥³ Today is the day you meet! Hug tight!",
  'miss.no_meetup': 'â³ No meetup date yet. Set it with /miss setmeetup',
  'miss.stats_title': 'ð *Your stats*',
  'miss.stat_diary': 'ð {count} diary entries',
  'miss.stat_questions': 'â {count} questions answered',
  'miss.stat_moods': '{emoji} {count} moods shared',
  'miss.set_meetup_btn': 'ð Set meetup date',
  'miss.set_meetup_prompt': 'Send your next meetup date: `YYYY-MM-DD`.',
  'miss.meetup_saved': 'Meetup date saved: {date}. Countdown begins! ð',
  'miss.invalid_date': 'Wrong date format. Use `YYYY-MM-DD`, e.g. 2025-12-31.',
  'miss.milestone':
    'ð *MILESTONE!* ð\nYou\'ve been together *{days}* days! Congrats on the journey. â¤ï¸',

  'datenight.menu': "ð¬ *DateNight* â what shall we do together tonight?",
  'datenight.movie_btn': 'ð¿ Watch together',
  'datenight.music_btn': 'ðµ Listen',
  'datenight.cook_btn': 'ð³ Cook together',
  'datenight.game_btn': 'ð® Play a game',
  'datenight.movie_title': 'ð¿ *Movie pick*',
  'datenight.movie_line': '*{title}* ({year}) â {genre}\n_{note}_',
  'datenight.movie_watchparty':
    'Watch together with *Teleparty* (Netflix/Disney+) or *Rave* (rave.io). Start together, auto-synced. ð¿',
  'datenight.music_none':
    'No shared playlist yet. Make a collaborative Spotify playlist, then save it with /datenight setplaylist <url>.',
  'datenight.music_has': 'ðµ Your playlist:\n{url}',
  'datenight.playlist_saved': 'Playlist saved! Enjoy listening together. ðµ',
  'datenight.playlist_prompt': 'Send your shared Spotify playlist URL.',
  'datenight.cook_title': 'ð³ *A recipe to cook together*',
  'datenight.cook_line': '*{name}* (â±ï¸ {time})\n\n*Ingredients:*\n{ingredients}\n\n*Steps:*\n{steps}',
  'datenight.game_title': 'ð® *2-player games*',
  'datenight.game_line': '*{name}* â {desc}\n{url}',
  'datenight.again_btn': 'ð Again',

  'letter.menu': 'ð *LoveLetter* â a letter to open in the future.',
  'letter.new_btn': 'âï¸ Write letter',
  'letter.pending_btn': 'ð® Scheduled',
  'letter.received_btn': 'ð¬ Received',
  'letter.content_prompt': 'Write your letter to your partner:',
  'letter.choose_when': 'When should it be delivered? Quick-pick or type a date:',
  'letter.preset_tomorrow': 'â­ï¸ Tomorrow',
  'letter.preset_week': 'ð In 1 week',
  'letter.preset_month': 'ð In 1 month',
  'letter.preset_anniv': 'ð Anniversary',
  'letter.preset_custom': 'âï¸ Type a date',
  'letter.ask_date': 'Send the delivery date: `YYYY-MM-DD`:',
  'letter.invalid_date': 'Wrong date format. Use `YYYY-MM-DD`.',
  'letter.date_past': 'That date is in the past. Pick a future date.',
  'letter.scheduled': 'Your letter is scheduled for *{date}*. ð',
  'letter.pending_empty': 'No scheduled letters.',
  'letter.pending_title': 'ð® *Scheduled letters* (content hidden until delivered)',
  'letter.pending_line': 'â¢ To {recipient}, delivers *{date}*',
  'letter.received_empty': "No letters received yet. Be patient, one may be on its way. ð",
  'letter.received_title': 'ð¬ *Letters for you*',
  'letter.received_line': 'From *{author}* ({date}):\n{content}',
  'letter.delivered': 'ð *A letter for you has arrived!* From {author}:\n\n{content}',

  'questions.menu': 'â *36 Questions* & more decks. One question per 24h, to keep it deep. â¨',
  'questions.start_btn': 'â¶ï¸ Start / continue',
  'questions.deck_aaron': 'ð 36 Questions (Aron)',
  'questions.deck_deep': 'ð­ Deep Talk',
  'questions.deck_future': 'ð® Future',
  'questions.deck_fantasy': 'â¨ Fantasy',
  'questions.choose_deck': 'Choose a deck:',
  'questions.cooldown': 'â³ Easy does it. The next question unlocks in {hours}h.',
  'questions.deck_done': "You've finished this deck! ð Try another one.",
  'questions.prompt': 'â *Question #{number}* ({deck})\n\n{question}\n\nType your answer (private for now):',
  'questions.answered_waiting': 'Saved. Waiting for {partner} to answer before revealing. ð',
  'questions.already_answered': 'You already answered this one. Waiting for your partner.',
  'questions.reveal_title': 'â¨ *Question #{number}*\n_{question}_',
  'questions.reveal_line': '*{name}*: {answer}',
  'questions.both_done': "You both answered! Here are your answers ð",
  'questions.answer_btn': 'âï¸ Answer',
  'questions.partner_started':
    "â¨ {name} started *36 Questions*! Tap to answer the same question.",

  'mood.prompt': 'How are you feeling? Pick one:',
  'mood.note_prompt': 'Add a note? Send text, or /skip.',
  'mood.saved': '{emoji} Mood saved. Thanks for sharing. â¤ï¸',
  'mood.partner_notified': "I'll let your partner know too.",
  'mood.partner_down':
    '{emoji} *{name}* is feeling low{note}. They might need you right now.\n\nð¡ {suggestion}',
  'mood.history_title': 'ð *Mood, last 30 days*',
  'mood.history_empty': 'No mood logs yet.',
  'mood.history_btn': 'ð History',
  'mood.note_label': ' (note: "{note}")',
  'mood.scale.1': 'really down',
  'mood.scale.2': 'low',
  'mood.scale.3': 'okay',
  'mood.scale.4': 'good',
  'mood.scale.5': 'happy',

  'timer.menu': 'â±ï¸ *TogetherTimer* â do activities together, apart.',
  'timer.type_sleep': 'ð´ Sleep',
  'timer.type_workout': 'ðª Workout',
  'timer.type_study': 'ð Study (Pomodoro)',
  'timer.type_meal': 'ð½ï¸ Meal',
  'timer.choose_duration': 'How long? (minutes)',
  'timer.invited': 'â±ï¸ *{name}* started *{activity}* for {minutes} min. Join?',
  'timer.join_btn': 'ð Join',
  'timer.started_solo': 'Timer {activity} started for {minutes} min. Your partner was notified. â±ï¸',
  'timer.partner_joined': '{name} joined! You start together now. â¤ï¸',
  'timer.you_joined': 'You joined {activity} with {name}. Go! ð',
  'timer.done': "â° Time's up for *{activity}*! ({minutes} min)",
  'timer.pomodoro_work': 'ð *Focus!* {minutes} min study session begins.',
  'timer.pomodoro_break': 'â *Break* {minutes} min. Stretch a little.',
  'timer.sleep_noise': 'ð´ Good night. White noise: https://www.youtube.com/watch?v=DWcJFNfaw9c',
  'timer.expired': 'This timer is no longer active.',

  'promise.menu': 'ð¤ *PromiseKeeper* â your promises & goals.',
  'promise.add_btn': 'â Add promise',
  'promise.list_btn': 'ð List',
  'promise.title_prompt': 'What is the promise/goal title?',
  'promise.desc_prompt': 'A short description? Send text, or /skip.',
  'promise.target_prompt': 'Target date? Format `YYYY-MM-DD`, or /skip.',
  'promise.added': 'Promise *{title}* created! ð¤',
  'promise.list_empty': 'No active promises. Add one with â Add promise.',
  'promise.list_title': 'ð¤ *Promises & goals*',
  'promise.list_line': '*#{id}* {title}\n{bar} {progress}%{target}',
  'promise.target_suffix': ' â¢ ð¯ {date}',
  'promise.update_usage': 'Usage: `/promise update <id> <0-100>`',
  'promise.update_notfound': 'No promise with that id.',
  'promise.updated': '*{title}* progress is now {progress}%. {bar}',
  'promise.completed': 'ð *PROMISE KEPT!* ð\n"{title}" hit 100%! Amazing. Celebrate! â¤ï¸',
  'promise.reminder': 'ð Weekly reminder â promises in progress:\n{list}\nKeep it up! ð¤',

  'settings.menu': 'âï¸ *Settings*',
  'settings.lang_btn': 'ð® Bahasa Indonesia',
  'settings.lang_changed': 'Language switched to English. ð¬ð§',
  'settings.delete_btn': 'ðï¸ Delete all my data',
  'settings.delete_confirm':
    'â ï¸ This permanently deletes *all* your couple data (diary, letters, answers...). Are you sure?',
  'settings.delete_yes': 'Yes, delete everything',
  'settings.deleted': 'All your data has been deleted. Thanks for using LoveSync. ð',
};

const dictionaries: Record<Language, Dict> = { id, en };

function interpolate(template: string, params?: TranslateParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in params ? String(params[key]) : `{${key}}`,
  );
}

export function translate(lang: Language, key: string, params?: TranslateParams): string {
  const template = dictionaries[lang]?.[key] ?? dictionaries.id[key] ?? key;
  // Templates use lightweight Markdown; render to HTML. Dynamic values passed in
  // `params` must already be escaped by the caller (see esc() in utils/format).
  return interpolate(mdToHtml(template), params);
}

export function i18nMiddleware(): MiddlewareFn<MyContext> {
  return async (ctx, next) => {
    const lang: Language =
      (ctx.user?.language as Language | undefined) ?? ctx.session.language ?? 'id';
    ctx.lang = lang;
    ctx.session.language = lang;
    ctx.t = (key, params) => translate(lang, key, params);
    await next();
  };
}
