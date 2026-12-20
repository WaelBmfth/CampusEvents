'use strict';

const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Event = require('../models/Event');
const Comment = require('../models/Comment');

const DAY = 24 * 60 * 60 * 1000;

function inDays(days, hour = 18, minute = 0) {
  const date = new Date(Date.now() + days * DAY);
  date.setHours(hour, minute, 0, 0);
  return date;
}

const DEMO_ACCOUNTS = [
  {
    name: 'Nour Ben Youssef',
    email: 'admin@campusevents.tn',
    password: 'Admin123!',
    role: 'admin',
    field: 'Administration',
  },
  {
    name: 'Amine Benali',
    email: 'organisateur@campusevents.tn',
    password: 'Organisateur123!',
    role: 'student',
    field: 'MPGL2',
  },
  {
    name: 'Sarra Trabelsi',
    email: 'etudiant@campusevents.tn',
    password: 'Etudiant123!',
    role: 'student',
    field: 'Licence Informatique',
  },
  {
    name: 'Yassine Gharbi',
    email: 'etudiant2@campusevents.tn',
    password: 'Etudiant123!',
    role: 'student',
    field: 'Cycle Ingénieur',
  },
];

async function seed() {
  await connectDB();

  await Promise.all([
    Comment.deleteMany({}),
    Event.deleteMany({}),
    User.deleteMany({}),
  ]);

  const [admin, organizer, student, student2] = await User.create(DEMO_ACCOUNTS);

  const allParticipants = [student._id, student2._id, admin._id];

  const eventsSeed = [
    {
      title: 'Tournoi de football inter-écoles',
      description:
        "Le grand tournoi annuel oppose les équipes des différentes écoles du campus. " +
        "Inscriptions par équipe de 7 joueurs, arbitrage assuré par la ligue universitaire. " +
        "Buvette et animations sur place.",
      club: 'Club Sportif Polytech',
      category: 'sport',
      date: inDays(3, 14, 0),
      location: 'Terrain synthétique du campus',
      capacity: 40,
      organizer: organizer._id,
      participants: allParticipants,
    },
    {
      title: 'Nuit du théâtre universitaire',
      description:
        "Trois troupes étudiantes présentent des pièces courtes autour du thème « Voyages ». " +
        "Entracte avec thé à la menthe et échanges avec les comédiens.",
      club: 'Club Culture & Arts',
      category: 'culture',
      date: inDays(5, 19, 30),
      location: 'Amphithéâtre Ibn Khaldoun',
      capacity: 80,
      organizer: organizer._id,
      participants: [student._id, admin._id],
    },
    {
      title: 'Hackathon IA & Campus durable',
      description:
        "24 heures pour imaginer des solutions numériques au service d'un campus plus durable. " +
        "Équipes de 4, mentorat par des enseignants et des professionnels, remise des prix en clôture.",
      club: 'Club Informatique',
      category: 'sciences',
      date: inDays(7, 9, 0),
      location: 'Laboratoire de génie logiciel',
      capacity: 50,
      organizer: admin._id,
      participants: [student._id, student2._id, organizer._id],
    },
    {
      title: 'Concert de la rentrée',
      description:
        "Une soirée musicale avec les talents du campus : groupes de rock, chorale et DJ set. " +
        "Ouvert à tous les étudiants et au personnel.",
      club: 'Club Musique',
      category: 'culture',
      date: inDays(10, 20, 0),
      location: 'Cour centrale',
      capacity: 120,
      organizer: organizer._id,
      participants: [student._id, admin._id, student2._id],
    },
    {
      title: 'Cross du campus 5 km',
      description:
        "Course ouverte à tous les niveaux, chronométrée par puce. " +
        "Échauffement collectif, ravitaillement et t-shirts pour les 100 premiers inscrits.",
      club: 'Club Running',
      category: 'sport',
      date: inDays(12, 8, 30),
      location: 'Départ devant le bâtiment principal',
      capacity: 100,
      organizer: organizer._id,
      participants: [student2._id],
    },
    {
      title: 'Conférence : cybersécurité au quotidien',
      description:
        "Un expert en sécurité numérique partage les bonnes pratiques pour protéger ses comptes, " +
        "ses données et son identité en ligne. Session de questions-réponses.",
      club: 'Club Sécurité Numérique',
      category: 'sciences',
      date: inDays(14, 16, 0),
      location: 'Salle de conférence B204',
      capacity: 60,
      organizer: organizer._id,
      participants: [student._id, admin._id],
    },
    {
      title: 'Atelier calligraphie arabe',
      description:
        "Découverte des styles de calligraphie et réalisation d'une composition personnelle. " +
        "Matériel fourni, places limitées pour garantir un accompagnement individualisé.",
      club: 'Club Patrimoine',
      category: 'culture',
      date: inDays(16, 15, 0),
      location: 'Atelier des arts, salle 12',
      capacity: 25,
      organizer: student._id,
      participants: [student2._id],
    },
    {
      title: "Tournoi d'échecs rapide 10+5",
      description:
        "Sept rondes de 10 minutes + 5 secondes d'incrément. " +
        "Classement par points, lots pour les trois premiers et prix du meilleur espoir.",
      club: 'Club Échecs',
      category: 'sciences',
      date: inDays(18, 13, 0),
      location: 'Bibliothèque universitaire, 1er étage',
      capacity: 32,
      organizer: organizer._id,
      participants: [student._id, student2._id, admin._id],
    },
    {
      title: 'Journée portes ouvertes des clubs',
      description:
        "Tous les clubs du campus tiennent un stand pour présenter leurs activités et recruter. " +
        "Animations, démonstrations et goûter partagé tout au long de l'après-midi.",
      club: 'Bureau des étudiants',
      category: 'autre',
      date: inDays(21, 11, 0),
      location: 'Esplanade du campus',
      capacity: 200,
      organizer: admin._id,
      participants: [organizer._id, student._id, student2._id],
    },
    {
      title: 'Soirée cinéma en plein air',
      description:
        "Projection d'un film culte sur grand écran dans la cour, suivie d'un débat. " +
        "Apportez une couverture, des coussins sont disponibles en nombre limité.",
      club: 'Ciné-Club',
      category: 'culture',
      date: inDays(24, 20, 30),
      location: 'Pelouse derrière la bibliothèque',
      capacity: 90,
      organizer: organizer._id,
      participants: [student._id, student2._id],
    },
    {
      title: 'Initiation à la robotique',
      description:
        "Atelier pratique pour programmer et piloter un petit robot mobile. " +
        "Aucun prérequis : tout est expliqué pas à pas et le matériel est fourni.",
      club: 'Club Robotique',
      category: 'sciences',
      date: inDays(28, 14, 0),
      location: 'Atelier mécanique, salle R3',
      capacity: 20,
      organizer: student._id,
      participants: [student2._id, admin._id],
    },
    {
      title: 'Café-débat : entreprendre pendant ses études',
      description:
        "Trois jeunes diplômés racontent leur parcours de création d'entreprise et répondent " +
        "aux questions. Café et viennoiseries offerts.",
      club: 'Junior Entreprise',
      category: 'autre',
      date: inDays(35, 17, 0),
      location: 'Cafétéria du campus',
      capacity: 45,
      organizer: organizer._id,
      participants: [student._id, admin._id],
    },
  ];

  const events = await Event.create(eventsSeed);

  await User.updateOne(
    { _id: student._id },
    { $set: { favorites: [events[0]._id, events[3]._id] } }
  );
  await User.updateOne(
    { _id: admin._id },
    { $set: { favorites: [events[1]._id] } }
  );

  await Comment.create([
    {
      event: events[0]._id,
      author: student._id,
      text: "Hâte de défendre les couleurs de notre école !",
    },
    {
      event: events[0]._id,
      author: student2._id,
      text: "Est-ce qu'il reste des places pour une deuxième équipe ?",
    },
    {
      event: events[0]._id,
      author: organizer._id,
      text: 'Oui, il reste encore quelques places : inscris-toi vite.',
    },
    {
      event: events[2]._id,
      author: student._id,
      text: 'Le thème est top, on cherche un dernier coéquipier pour compléter notre équipe.',
    },
    {
      event: events[3]._id,
      author: admin._id,
      text: "La programmation de la soirée sera publiée la semaine prochaine.",
    },
  ]);

  console.log('Base CampusEvents réinitialisée et peuplée avec succès.');
  console.log(`- ${DEMO_ACCOUNTS.length} utilisateurs`);
  console.log(`- ${events.length} événements futurs`);
  console.log('- 5 commentaires');
  console.log('\nComptes de démonstration :');
  DEMO_ACCOUNTS.forEach((account) => {
    console.log(`  ${account.role.padEnd(7)} ${account.email} / ${account.password}`);
  });
}

if (require.main === module) {
  seed()
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('[seed] Échec :', error);
      disconnectDB()
        .catch(() => {})
        .finally(() => process.exit(1));
    });
}

module.exports = seed;
