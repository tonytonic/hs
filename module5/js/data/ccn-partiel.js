/**
 * CCN_PARTIEL v2.3 (03/10/2026 : plafonds, taux et prévenance par convention vérifiés contre le fonds droit ; IDCC 3239 sans majoration ni plafond, temps plein 40 h) — v2.2 — 316 conventions collectives (recroisement 18/07/2026)
 * Règles heures complémentaires (temps partiel) — vérifiées Légifrance 2026
 *
 * Méthodologie :
 * - cap=0.33 : accord de branche étendu confirmé (Art. L3123-20)
 * - cap=0.10 : droit commun, à défaut d'accord (Art. L3123-28)
 * - notice=7 : délai de prévenance défaut (L3123-31) ; 3 si CCN prévoit un accord (L3123-24)
 * - avenantPossible : true si la CCN prévoit un accord de branche étendu L3123-22
 *   (ou x.avenant:true ; x.avenantMaj = majoration des heures de l'avenant, x.avenantMax = nb max/an)
 * - Sources : Légifrance, code.travail.gouv.fr, convention.fr
 * - v2.1 : IDCC 1979 doublons aliasés (19791/19792/19793), IDCC inventés corrigés,
 *          SYNTEC rate1 ramené à 0.10 (minimum légal)
 * - v2.2 (18/07/2026) : backbone idcc/nom/secteur recroisé contre
 *   conventions-collectives.js v5.6.12 (déjà vérifié 6 sources officielles,
 *   même audit que le module 6) -- même dérive constatée que sur les autres
 *   modules : 256 IDCC orphelins (ne correspondaient plus à aucune CCN
 *   active, ex: 1702 étiqueté "Conserves légumes viandes poissons" alors
 *   que 1702 = Ouvriers de travaux publics), 53 noms incohérents, 156 IDCC
 *   manquants. 108 entrées correctement nommées conservées telles quelles,
 *   45 d'entre elles avec un groupe/cap déjà spécifiquement recherché
 *   (hors défaut DC/10%) conservées sans modification. Les 52 dont le nom
 *   ne correspondait pas ont été réinitialisées en DC/10% par prudence
 *   plutôt que de garder un cap spécifique associé au mauvais sujet.
 *   316 entrées au total désormais (aligné sur le fichier commun).
 */
(function(global) {
'use strict';

// ── RÈGLES HC PAR GROUPE ─────────────────────────────────────────────
const REGLES_HC = {
  DC:        { cap:0.10, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Droit commun — Art. L3123-28/L3123-29 sans accord de branche' },
  IAA180:    { cap:0.10, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'IAA/BTP/Imprimerie — pas d\'accord branche 1/3 temps partiel' },
  HCR:       { cap:0.33, rate1:0.10, rate2:0.25, threshold:0.10, notice:3, note:'HCR — avenant n°2 du 05/02/2007 étendu, plafond 1/3, prévenance 3j par accord (Légifrance)' },
  BOULAN329: { cap:0.33, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Boulangerie artisanale — accord de branche étendu, plafond 1/3' },
  CHIM130:   { cap:0.10, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Chimie — plafond 10% (temps partiel rare)' },
  PETRO:     { cap:0.10, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Pétrole — plafond 10%' },
  PHARMA:    { cap:0.10, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Industrie pharmaceutique — plafond 10%' },
  PHARMO150: { cap:0.10, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Pharmacie officine — plafond 10% (Art. 13 CCN)' },
  ASSUR70:   { cap:0.10, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Assurances — plafond 10% (majorité forfait jours)' },
  COIF200:   { cap:0.33, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Coiffure — accord de branche étendu, plafond 1/3' },
  SECU329:   { cap:0.33, rate1:0.10, rate2:0.25, threshold:0.10, notice:3, note:'Sécurité privée — accord branche étendu, plafond 1/3, prévenance 3j par accord' },
  PROP190:   { cap:0.33, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Propreté — Art. 7 CCN 3186, accord étendu, plafond 1/3' },
  SYNTEC130: { cap:0.10, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Syntec — plafond légal 10%, majoration 10% puis 25% (Art. L3123-29)' },
  HOSPI130:  { cap:0.33, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Hospitalisation privée FEHAP — accord branche étendu, plafond 1/3' },
  TRANSP:    { cap:0.10, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Transport routier — plafond 10% pour les temps partiels' },
  ANIM70:    { cap:0.33, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Animation ÉCLAT — avenant n°201 du 20/09/2023, plafond 1/3' },
  PEMP:      { cap:1, rate1:0, rate2:0, threshold:1, notice:7, tempsPlein:40, sansMajoration:true, note:'Particuliers employeurs (IDCC 3239) — règles du Code sur le temps partiel non applicables (L7221-2) : heures au-delà du contrat payées au taux normal jusqu\'à 40 h (sauf majoration prévue au contrat) ; au-delà de 40 h, heures supplémentaires (+25 % puis +50 %, art. 147)' },
  AMAT:      { cap:1, rate1:0, rate2:0, threshold:1, notice:7, tempsPlein:45, sansMajoration:true, note:'Assistant(e) maternel(le) (IDCC 3239) — heures au-delà du contrat jusqu\'à 45 h : heures complémentaires, majorées seulement si le contrat le prévoit (art. 110.2) ; au-delà de 45 h : heures majorées au taux du contrat, au moins 10 % (art. 110.1)' },
  CSS60:    { cap:0.10, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, note:'Centres sociaux — plafond 10%' },
};

// ── 422 CCN FRANCE ───────────────────────────────────────────────────
const CCN_PARTIEL_ALIASES = [
  {i:7018,n:"Entreprises du paysage",s:"Paysage",g:"DC",cap:0.1,fj:false},
  {i:7024,n:"Production agricole et CUMA",s:"Agriculture",g:"DC",cap:0.1,fj:false},
  {i:7005,n:"Caves coopératives vinicoles",s:"Viticulture",g:"DC",cap:0.33,fj:false,x:{rate1:0.15,rate2:0.25,notice:6,src:'audit fonds droit 03/10/2026'}},
  {i:2728,n:"Sucre sucreries distilleries raffineries",s:"IAA sucre",g:"DC",cap:0.1,fj:false},
  {i:112,n:"Industrie laitière",s:"IAA laitier",g:"DC",cap:0.1,fj:false},
  {i:843,n:"Boulangerie-pâtisserie artisanale",s:"Artisanat alimentaire",g:"BOULAN329",cap:0.33,fj:false},
  {i:953,n:"Charcuterie de détail",s:"Artisanat charcuterie",g:"DC",cap:0.33,fj:false,x:{rate1:0.25,rate2:0.25,notice:3,src:'audit fonds droit 03/10/2026'}},
  {i:3253,n:"Cabinets d'avocats (personnel salarié)",s:"Avocats",g:"DC",cap:0.1,fj:false},
  {i:1987,n:"Pâtes alimentaires",s:"IAA pâtes",g:"DC",cap:0.1,fj:false},
  {i:1596,n:"Bâtiment Ouvriers plus 10 salariés",s:"Bâtiment",g:"IAA180",cap:0.1,fj:false},
  {i:1597,n:"Bâtiment Ouvriers moins 10 salariés",s:"Bâtiment",g:"IAA180",cap:0.1,fj:false},
  {i:2332,n:"Architecture cabinets",s:"Architecture",g:"IAA180",cap:0.1,fj:true},
  {i:44,n:"Industries chimiques",s:"Industrie chimique",g:"CHIM130",cap:0.1,fj:true},
  {i:1388,n:"Industrie du pétrole",s:"Energie pétrolière",g:"PETRO",cap:0.1,fj:true},
  {i:292,n:"Plasturgie",s:"Industrie plastique",g:"DC",cap:0.1,fj:true},
  {i:176,n:"Industrie pharmaceutique",s:"Industrie pharmaceutique",g:"DC",cap:0.1,fj:false},
  {i:1555,n:"Fabrication commerce produits pharma para-pharma vétérinaire",s:"Pharmacie vétérinaire",g:"DC",cap:0.33,fj:false,x:{rate1:0.15,rate2:0.25,src:'audit fonds droit 03/10/2026'}},
  {i:493,n:"Vins, cidres, jus de fruits, sirops, spiritueux et liqueurs de France",s:"Vins spiritueux",g:"DC",cap:0.1,fj:false},
  {i:3238,n:"Papiers et cartons industries",s:"Industrie papier",g:"DC",cap:0.1,fj:false},
  {i:489,n:"Cartonnage industries",s:"Industrie cartonnage",g:"DC",cap:0.33,fj:false},
  {i:3248,n:"Métallurgie accord national unique 2023",s:"Métallurgie",g:"DC",cap:0.2,fj:true},
  {i:2046,n:"Centres de lutte contre le cancer (CLCC)",s:"Santé oncologie",g:"DC",cap:0.1,fj:false},
  {i:247,n:"Industries de l'habillement",s:"Habillement",g:"DC",cap:0.1,fj:false},
  {i:1580,n:"Chaussure industrie",s:"Industrie chaussure",g:"DC",cap:0.1,fj:false},
  {i:2528,n:"Maroquinerie gainerie bracelets cuir",s:"Industrie maroquinerie",g:"DC",cap:0.1,fj:false},
  {i:5001,n:"Industries électriques et gazières IEG",s:"Energie EDF GDF",g:"DC",cap:0.1,fj:false},
  {i:1413,n:"Salariés permanents des entreprises de travail temporaire",s:"Travail temporaire",g:"DC",cap:0.33,fj:false,x:{rate1:0.10,rate2:0.25,src:'accord du 9 janvier 2026, art. 26.1 : un tiers du contrat, au 1er janvier 2027'}},
  {i:637,n:"Récupération industrie et commerces",s:"Recyclage récupération",g:"DC",cap:0.33,fj:false,x:{rate1:0.25,rate2:0.25,src:'audit fonds droit 03/10/2026'}},
  {i:2216,n:"Grande distribution alimentaire supermarchés hypermarchés",s:"Grande distribution alim.",g:"IAA180",cap:0.33,fj:false},
  {i:573,n:"Commerce de gros alimentaire",s:"Commerce de gros alim.",g:"IAA180",cap:0.33,fj:true},
  {i:5730,n:"Commerce de gros non alimentaire",s:"Commerce de gros non alim.",g:"DC",cap:0.1,fj:false},
  {i:1501,n:"Restauration rapide",s:"Restauration rapide",g:"DC",cap:0.33,fj:false,x:{notice:3,src:'art. 4.11 : prévenance 3 jours'}},
  {i:1979,n:"Hôtels Cafés Restaurants HCR",s:"HCR",g:"HCR",cap:0.33,fj:false},
  {i:1517,n:"Commerce de détail non alimentaire",s:"Commerce de détail",g:"IAA180",cap:0.33,fj:false},
  {i:1483,n:"Habillement commerce de détail",s:"Commerce textile",g:"DC",cap:0.33,fj:false},
  {i:468,n:"Chaussure commerce succursaliste",s:"Commerce chaussures",g:"DC",cap:0.1,fj:false},
  {i:1431,n:"Optique lunetterie de détail",s:"Optique",g:"DC",cap:0.33,fj:false},
  {i:3255,n:"Activités industrielles de boulangerie et pâtisserie",s:"Boulangerie industrielle",g:"DC",cap:0.33,fj:false},
  {i:1996,n:"Pharmacies officine",s:"Pharmacie",g:"PHARMO150",cap:0.1,fj:false,x:{rate1:0.15,rate2:0.15,src:'audit fonds droit 03/10/2026'}},
  {i:1606,n:"Bricolage commerce de détail",s:"Commerce bricolage",g:"DC",cap:0.33,fj:false},
  {i:993,n:"Prothèse dentaire laboratoires",s:"Santé dentaire labo",g:"DC",cap:0.1,fj:false},
  {i:3237,n:"Commerce de détail alimentaire spécialisé",s:"Commerce alim spécialisé",g:"DC",cap:0.33,fj:false,x:{notice:3,src:'audit fonds droit 03/10/2026'}},
  {i:2596,n:"Coiffure entreprises",s:"Coiffure",g:"DC",cap:0.33,fj:false,x:{rate1:0.12,rate2:0.25,notice:3,src:'avenant n° 38 : prévenance 3 jours'}},
  {i:1672,n:"Sociétés assurances",s:"Assurance",g:"ASSUR70",cap:0.1,fj:true},
  {i:2120,n:"Banque (AFB)",s:"Banque mutualiste",g:"DC",cap:0.1,fj:true},
  {i:1351,n:"Prévention et sécurité privée gardiennage",s:"Sécurité privée",g:"SECU329",cap:0.33,fj:false},
  {i:3043,n:"Nettoyage entreprises de propreté",s:"Propreté",g:"DC",cap:0.33,fj:false,x:{rate1:0.11,rate2:0.25,src:'audit fonds droit 03/10/2026'}},
  {i:1527,n:"Immobilier agents gestionnaires syndics",s:"Immobilier",g:"DC",cap:0.33,fj:true},
  {i:1512,n:"Promotion immobilière",s:"Promotion immobilière",g:"DC",cap:0.1,fj:true},
  {i:218,n:"Organismes de Sécurité sociale (UCANSS)",s:"Sécurité sociale",g:"DC",cap:0.1,fj:true},
  {i:3250,n:"Commissaires de justice et sociétés de ventes volontaires",s:"Commissaires justice ventes volontaires",g:"DC",cap:0.33,fj:false},
  {i:1486,n:"Syntec bureaux études techniques informatique ingénierie conseil",s:"IT ingénierie conseil",g:"SYNTEC130",cap:0.33,fj:true,x:{notice:3,src:'audit fonds droit 03/10/2026'}},
  {i:2264,n:"Hospitalisation privée",s:"Santé privée",g:"HOSPI130",cap:0.33,fj:true},
  {i:1922,n:"Radiodiffusion audiovisuel public et privé",s:"Audiovisuel",g:"DC",cap:0.33,fj:false,x:{rate1:0.25,rate2:0.3,src:'audit fonds droit 03/10/2026'}},
  {i:184,n:"Imprimerie de labeur industries graphiques",s:"Imprimerie",g:"DC",cap:0.1,fj:false},
  {i:2121,n:"Edition livres presse multimédia",s:"Edition",g:"DC",cap:0.1,fj:true},
  {i:1619,n:"Cabinets dentaires",s:"Santé dentaire",g:"DC",cap:0.33,fj:false,x:{rate1:0.15,rate2:0.25,src:'audit fonds droit 03/10/2026'}},
  {i:2941,n:"Aide accompagnement soins à domicile BASS",s:"Aide à domicile",g:"DC",cap:0.33,fj:false},
  {i:413,n:"CCN 66 inadaptés handicapés",s:"Médico-social CCN 66",g:"DC",cap:0.1,fj:false},
  {i:3217,n:"Branche ferroviaire (CCN du 31 mai 2016)",s:"Transport ferroviaire",g:"DC",cap:0.33,fj:false},
  {i:2205,n:"Notariat",s:"Notariat",g:"DC",cap:0.1,fj:false},
  {i:16,n:"Transport routier de marchandises",s:"Transport routier marchandises",g:"TRANSP",cap:0.33,fj:false},
  {i:2002,n:"Blanchisserie, teinturerie et nettoyage (pressing)",s:"Blanchisserie pressing",g:"DC",cap:0.33,fj:false},
  {i:5021,n:"Statut de la Fonction publique territoriale",s:"Fonction publique",g:"DC",cap:0.1,fj:false},
  {i:1631,n:"Organismes de tourisme et hôtellerie de plein air",s:"Tourisme",g:"DC",cap:0.33,fj:false},
  {i:2511,n:"Sport entreprises du secteur sportif",s:"Sport",g:"DC",cap:0.33,fj:false,x:{rate1:0.1,rate2:0.1,src:'audit fonds droit 03/10/2026'}},
  {i:2257,n:"Casinos",s:"Jeux casinos",g:"DC",cap:0.3,fj:false},
  {i:1516,n:"Formation professionnelle continue",s:"Formation professionnelle",g:"DC",cap:0.33,fj:true,x:{rate1:0.2,rate2:0.25,src:'audit fonds droit 03/10/2026'}},
  {i:1518,n:"Animation ÉCLAT structures employant animateurs",s:"Animation ESS",g:"ANIM70",cap:0.33,fj:false,x:{rate1:0.17,rate2:0.17,src:'art. 5.9.5 : +17 % dès la 1re heure complémentaire'}},
  {i:1261,n:"Centres sociaux et socio-culturels",s:"Action sociale",g:"CSS60",cap:0.33,fj:false},
  {i:2198,n:"Vente à distance e-commerce",s:"Commerce distance",g:"DC",cap:0.33,fj:true},
  {i:29,n:"Médico-social FEHAP CCN 51",s:"Médico-social FEHAP",g:"DC",cap:0.1,fj:false},
  {i:43,n:"Import-export et commerce international",s:"Commerce international",g:"DC",cap:0.1,fj:false},
  {i:45,n:"Caoutchouc industrie",s:"Industrie caoutchouc",g:"DC",cap:0.1,fj:false},
  {i:3222,n:"Menuiseries charpentes constructions industrialisées",s:"Industrie bois",g:"DC",cap:0.33,fj:false},
  {i:3249,n:"Industries de carrières et matériaux de construction",s:"Carrières matériaux construction",g:"DC",cap:0.25,fj:false},
  {i:158,n:"Bois scieries négoce importation",s:"Industrie bois négoce",g:"DC",cap:0.1,fj:false},
  {i:3205,n:"Coopératives de consommation",s:"Coopératives",g:"DC",cap:0.33,fj:false},
  {i:3244,n:"Professions réglementées auprès des juridictions",s:"Juridictions professions réglementées",g:"DC",cap:0.33,fj:false},
  {i:275,n:"Transport aérien personnel au sol accord national",s:"Transport aérien sol",g:"DC",cap:0.1,fj:false},
  {i:303,n:"Couture parisienne",s:"Mode couture",g:"DC",cap:0.1,fj:false},
  {i:3216,n:"Ouvriers négoce matériaux construction",s:"Négoce matériaux",g:"DC",cap:0.33,fj:false,x:{notice:3,src:'art. 4.3.4 : prévenance 3 jours ouvrables'}},
  {i:3097,n:"Production cinématographique acteurs",s:"Cinéma production",g:"DC",cap:0.33,fj:false,x:{notice:3,src:'audit fonds droit 03/10/2026'}},
  {i:454,n:"Remontées mécaniques domaines skiables",s:"Tourisme ski",g:"DC",cap:0.33,fj:false,x:{rate1:0.1,rate2:0.1,src:'audit fonds droit 03/10/2026'}},
  {i:478,n:"Sociétés financières établissements financiers",s:"Finance",g:"DC",cap:0.1,fj:false},
  {i:500,n:"Commerce gros habillement mercerie chaussure jouet",s:"Commerce gros habillement",g:"DC",cap:0.1,fj:false},
  {i:538,n:"Manutention ferroviaire travaux connexes",s:"Transport ferroviaire manut.",g:"DC",cap:0.33,fj:false},
  {i:18,n:"Industries textiles",s:"Industrie textile",g:"DC",cap:0.1,fj:false},
  {i:669,n:"Industries de fabrication mécanique du verre",s:"Industrie verrière",g:"DC",cap:0.1,fj:false},
  {i:1930,n:"Métiers de la transformation des grains (meunerie)",s:"Meunerie",g:"DC",cap:0.33,fj:false},
  {i:2336,n:"Habitat et logement accompagnés (ex-foyers de jeunes travailleurs)",s:"FJT habitat jeunes",g:"DC",cap:0.33,fj:false},
  {i:2378,n:"Salariés intérimaires des entreprises de travail temporaire",s:"Travail temporaire",g:"DC",cap:0.1,fj:false},
  {i:3252,n:"Entreprises au service de la création et de l'événement",s:"Création événement entreprises",g:"DC",cap:0.1,fj:false,x:{rate1:0.25,rate2:0.25,src:'audit fonds droit 03/10/2026'}},
  {i:5619,n:"Pêche professionnelle maritime (CCN provisoire)",s:"Pêche maritime",g:"DC",cap:0.1,fj:false},
  {i:653,n:"Producteurs salariés assurances services extérieurs",s:"Assurance producteurs",g:"DC",cap:0.1,fj:false},
  {i:716,n:"Employés ouvriers distribution cinématographique",s:"Cinéma distribution",g:"DC",cap:0.1,fj:false},
  {i:3243,n:"Commerces de quincaillerie, fournitures industrielles, fers, métaux et équipements de la maison",s:"Quincaillerie fournitures",g:"DC",cap:0.33,fj:false,x:{notice:3,src:'audit fonds droit 03/10/2026'}},
  {i:733,n:"Détaillants en chaussures",s:"Commerce chaussures détail",g:"DC",cap:0.1,fj:false},
  {i:759,n:"Pompes funèbres",s:"Services funéraires",g:"DC",cap:0.1,fj:false},
  {i:787,n:"Cabinets experts-comptables commissaires aux comptes",s:"Finance audit comptable",g:"DC",cap:0.33,fj:false},
  {i:3224,n:"Distribution et commerce de gros des papiers-cartons",s:"Distribution papiers cartons",g:"DC",cap:0.1,fj:false},
  {i:804,n:"Voyageurs représentants placiers VRP accord national",s:"VRP",g:"DC",cap:0.1,fj:false},
  {i:892,n:"Cadres distribution films cinéma",s:"Cinéma distribution cadres",g:"DC",cap:0.1,fj:false},
  {i:897,n:"Services de santé au travail interentreprises",s:"Santé travail",g:"DC",cap:0.3,fj:false},
  {i:915,n:"Expertises évaluations industrielles commerciales",s:"Expertise évaluation",g:"DC",cap:0.33,fj:false},
  {i:959,n:"Laboratoires analyses médicales extra-hospitaliers",s:"Biologie médicale labo",g:"DC",cap:0.1,fj:false},
  {i:3254,n:"Boucherie-Poissonnerie",s:"Boucherie poissonnerie",g:"DC",cap:0.1,fj:false},
  {i:998,n:"Exploitation équipements thermiques génie climatique",s:"Génie climatique exploitation",g:"DC",cap:0.1,fj:false},
  {i:1043,n:"Gardiens concierges employés immeubles résidences",s:"Gardiennage immeuble",g:"DC",cap:0.33,fj:false,x:{rate1:0.2,rate2:0.2,src:'audit fonds droit 03/10/2026'}},
  {i:1077,n:"Négoce industrie produits sol engrais",s:"Négoce agricole",g:"DC",cap:0.1,fj:false},
  {i:1090,n:"Commerce réparation automobile cycle motocycle",s:"Automobile commerce réparation",g:"DC",cap:0.25,fj:false},
  {i:1170,n:"Industrie tuiles et briques CCNTB",s:"Industrie matériaux",g:"DC",cap:0.1,fj:false},
  {i:1256,n:"Cadres entreprises équipements thermiques climatisation",s:"Génie climatique cadres",g:"DC",cap:0.1,fj:false},
  {i:1267,n:"Pâtisserie",s:"Artisanat pâtisserie",g:"DC",cap:0.33,fj:false},
  {i:1286,n:"Confiserie chocolaterie biscuiterie détail artisans",s:"Artisanat confiserie",g:"DC",cap:0.33,fj:false},
  {i:1307,n:"Exploitation cinématographique",s:"Cinéma exploitation",g:"DC",cap:0.33,fj:false},
  {i:1405,n:"Expédition exportation fruits légumes",s:"Commerce fruits légumes",g:"DC",cap:0.33,fj:false},
  {i:1408,n:"Distribution logistique services énergies proximité",s:"Distribution énergie",g:"DC",cap:0.3,fj:false},
  {i:1412,n:"Installation entretien réparation matériel thermique frigorifique",s:"Génie climatique install.",g:"DC",cap:0.1,fj:false},
  {i:2335,n:"Personnel agences générales assurances",s:"Assurance agences personnel",g:"DC",cap:0.1,fj:false},
  {i:2683,n:"Portage de presse",s:"Presse portage",g:"DC",cap:0.1,fj:false},
  {i:2691,n:"Enseignement privé indépendant",s:"Education privée",g:"DC",cap:0.33,fj:false},
  {i:2727,n:"Omnipraticiens entreprises privées",s:"Santé omnipraticiens",g:"DC",cap:0.1,fj:false},
  {i:2931,n:"Activités marchés financiers",s:"Finance marchés",g:"DC",cap:0.1,fj:false},
  {i:2972,n:"Personnel sédentaire navigation",s:"Transport maritime",g:"DC",cap:0.33,fj:false,x:{rate1:0.1,rate2:0.1,src:'audit fonds droit 03/10/2026'}},
  {i:3013,n:"Librairie indépendante",s:"Commerce librairie",g:"DC",cap:0.33,fj:false},
  {i:3016,n:"Ateliers chantiers insertion",s:"Insertion professionnelle",g:"DC",cap:0.33,fj:false},
  {i:3017,n:"Ports et manutention unifiée",s:"Transport maritime port",g:"DC",cap:0.1,fj:false},
  {i:3032,n:"Esthétique cosmétique parfumerie",s:"Esthétique beauté",g:"DC",cap:0.1,fj:false},
  {i:3109,n:"Cinq branches industries alimentaires diverses (biscuiterie, confiserie, chocolaterie…)",s:"Industries alimentaires diverses",g:"DC",cap:0.33,fj:false},
  {i:3127,n:"Entreprises services à la personne",s:"Services personne",g:"DC",cap:0.33,fj:false},
  {i:3203,n:"Structures coopératives agricoles bétail viande",s:"Coopérative viande",g:"DC",cap:0.1,fj:false},
  {i:2543,n:"Cabinets géomètres-experts topographes",s:"Géomètre expert",g:"DC",cap:0.1,fj:false},
  {i:3230,n:"Presse magazine et presse d'information spécialisée",s:"Presse",g:"DC",cap:0.1,fj:false},
  {i:3239,n:"Particuliers employeurs emploi à domicile",s:"Emploi domicile",g:"PEMP",cap:1,fj:false},
  {i:3239,n:"Assistant(e) maternel(le) agréé(e) — particuliers employeurs",s:"Assistant maternel",g:"AMAT",cap:1,fj:false},
  {i:1607,n:"Jeux jouets articles de fêtes puériculture",s:"Industrie jouets puériculture",g:"DC",cap:0.1,fj:false},
  {i:1266,n:"Restauration de collectivités",s:"Restauration collective",g:"DC",cap:0.25,fj:false},
  {i:1978,n:"Fleuristes vente et services animaux familiers",s:"Fleuristes animalerie",g:"DC",cap:0.1,fj:false},
  {i:2247,n:"Courtage assurances et réassurances",s:"Assurance courtage",g:"DC",cap:0.1,fj:false},
  {i:7002,n:"Coopératives agricoles céréales meunerie alimentation bétail oléagineux",s:"Coopératives agricoles",g:"DC",cap:0.33,fj:false,x:{rate1:0.15,rate2:0.25,notice:3,src:'audit fonds droit 03/10/2026'}},
  {i:86,n:"Entreprises de publicité et assimilées",s:"Publicité",g:"DC",cap:0.1,fj:false},
  {i:200,n:"Exploitations frigorifiques",s:"Froid industriel",g:"DC",cap:0.1,fj:false},
  {i:306,n:"Cadres techniques de la presse quotidienne parisienne",s:"Presse parisienne cadres",g:"DC",cap:0.1,fj:false},
  {i:394,n:"Employés de la presse quotidienne parisienne",s:"Presse parisienne employés",g:"DC",cap:0.1,fj:false},
  {i:405,n:"Établissements médico-sociaux UNISSS FFESCPE (enfants, adolescents)",s:"Médico-social enfants",g:"DC",cap:0.1,fj:false},
  {i:509,n:"Cadres administratifs de la presse quotidienne parisienne",s:"Presse parisienne administratifs",g:"DC",cap:0.1,fj:false},
  {i:3251,n:"Bijouterie, joaillerie, orfèvrerie",s:"Bijouterie joaillerie",g:"DC",cap:0.33,fj:true,x:{rate1:0.25,rate2:0.25,src:'accord du 3/10/2023 art. 18 : jusqu\'au tiers du contrat, +25 % dès la 1re heure'}},
  {i:675,n:"Maisons à succursales de vente au détail d'habillement",s:"Habillement succursales",g:"DC",cap:0.33,fj:false},
  {i:783,n:"Centres d'hébergement et de réadaptation sociale (CHRS, SOP)",s:"Hébergement réadaptation sociale",g:"DC",cap:0.1,fj:false},
  {i:1031,n:"Fédération nationale des associations familiales rurales (FNAFR)",s:"Associations familiales rurales",g:"DC",cap:0.1,fj:false},
  {i:1147,n:"Personnel des cabinets médicaux",s:"Cabinets médicaux",g:"DC",cap:0.33,fj:false,x:{notice:3,src:'avenant n° 64 art. 8 : prévenance 3 jours'}},
  {i:1182,n:"Personnels des ports de plaisance",s:"Ports de plaisance",g:"DC",cap:0.1,fj:false},
  {i:1285,n:"Entreprises artistiques et culturelles (SYNDEAC)",s:"Entreprises artistiques culturelles",g:"DC",cap:0.33,fj:false},
  {i:1311,n:"Restauration ferroviaire",s:"Restauration ferroviaire",g:"DC",cap:0.1,fj:false},
  {i:1316,n:"Organismes de tourisme social et familial",s:"Tourisme social familial",g:"DC",cap:0.1,fj:false},
  {i:1396,n:"Industries de produits alimentaires élaborés",s:"Produits alimentaires élaborés",g:"DC",cap:0.33,fj:false},
  {i:1404,n:"Commerce, location, réparation de tracteurs et matériels agricoles, TP, bâtiment, motoculture (SEDIMA)",s:"Matériels agricoles TP SEDIMA",g:"DC",cap:0.33,fj:false},
  {i:1411,n:"Fabrication de l'ameublement",s:"Ameublement fabrication",g:"DC",cap:0.1,fj:false},
  {i:1424,n:"Réseaux de transports publics urbains de voyageurs",s:"Transports urbains voyageurs",g:"DC",cap:0.1,fj:false},
  {i:1468,n:"Branche du Crédit mutuel",s:"Crédit mutuel",g:"DC",cap:0.1,fj:false},
  {i:1480,n:"Journalistes",s:"Journalisme",g:"DC",cap:0.33,fj:false,x:{rate1:0.25,rate2:0.3,src:'audit fonds droit 03/10/2026'}},
  {i:1487,n:"Commerce de détail de l'horlogerie-bijouterie",s:"Horlogerie bijouterie détail",g:"DC",cap:0.1,fj:false},
  {i:1499,n:"Miroiterie, transformation et négoce du verre",s:"Miroiterie verre",g:"DC",cap:0.1,fj:false},
  {i:1505,n:"Commerce de détail alimentaire non spécialisé",s:"Alimentaire détail non spécialisé",g:"DC",cap:0.33,fj:false,x:{notice:3,src:'art. 34.4 : prévenance 3 jours ouvrés'}},
  {i:1513,n:"Activités de production des eaux embouteillées, boissons rafraîchissantes sans alcool et bière",s:"Eaux embouteillées boissons",g:"DC",cap:0.33,fj:false},
  {i:1534,n:"Entreprises de l'industrie et des commerces en gros des viandes",s:"Commerce gros viandes",g:"DC",cap:0.33,fj:false,x:{rate1:0.1,rate2:0.1,src:'audit fonds droit 03/10/2026'}},
  {i:1536,n:"Distributeurs conseils hors domicile (CHD)",s:"Distributeurs boissons CHD",g:"DC",cap:0.1,fj:false},
  {i:1539,n:"Commerces de détail de papeterie, fournitures de bureau, bureautique, informatique et librairie",s:"Papeterie fournitures bureau",g:"DC",cap:0.1,fj:false},
  {i:1557,n:"Commerce des articles de sports et d'équipements de loisirs",s:"Sports équipements loisirs",g:"DC",cap:0.33,fj:false},
  {i:1558,n:"Personnel des industries céramiques de France",s:"Industries céramiques",g:"DC",cap:0.1,fj:false},
  {i:1586,n:"Industrie de la salaison, charcuterie en gros et conserves de viandes",s:"Salaison charcuterie gros",g:"DC",cap:0.1,fj:false},
  {i:1589,n:"Mareyeurs-expéditeurs",s:"Mareyeurs expéditeurs",g:"DC",cap:0.33,fj:false},
  {i:1605,n:"Entreprises de désinfection, désinsectisation, dératisation (3D)",s:"Désinfection dératisation",g:"DC",cap:0.1,fj:false},
  {i:1611,n:"Entreprises de logistique de communication écrite directe",s:"Logistique publicité directe",g:"DC",cap:0.1,fj:false},
  {i:1612,n:"Personnel navigant des essais et réceptions",s:"Aviation essais réceptions",g:"DC",cap:0.1,fj:false},
  {i:1621,n:"Répartition pharmaceutique",s:"Répartition pharmaceutique",g:"DC",cap:0.33,fj:false},
  {i:1671,n:"Maisons d'étudiants",s:"Maisons d'étudiants",g:"DC",cap:0.33,fj:false},
  {i:1679,n:"Inspection d'assurance",s:"Inspection d'assurance",g:"DC",cap:0.1,fj:false},
  {i:1686,n:"Commerces et services de l'audiovisuel, de l'électronique et de l'équipement ménager",s:"Audiovisuel électroménager",g:"DC",cap:0.33,fj:false},
  {i:1702,n:"Ouvriers de travaux publics",s:"Travaux publics ouvriers",g:"DC",cap:0.1,fj:false},
  {i:1760,n:"Jardineries et graineteries",s:"Jardineries graineteries",g:"DC",cap:0.33,fj:false},
  {i:1790,n:"Espaces de loisirs, d'attractions et culturels",s:"Loisirs attractions culturels",g:"DC",cap:0.1,fj:false},
  {i:1794,n:"Personnel des institutions de retraite complémentaire",s:"Retraite complémentaire",g:"DC",cap:0.1,fj:false},
  {i:1801,n:"Sociétés d'assistance",s:"Sociétés d'assistance",g:"DC",cap:0.33,fj:false,x:{notice:3,avenant:true,avenantMaj:0.10,avenantMax:8,avenantSemaines:26,avenantNonEtendu:true,src:'art. 59 : plafond 1/3, prévenance 3 jours ; avenant n° 56 du 14/04/2026 (non étendu, en vigueur le 08/07/2026) : compléments d\'heures par avenant, 8 par an, 26 semaines cumulées (32 à la demande du salarié), heures de l\'avenant majorées de 10 %'}},
  {i:1821,n:"Professions regroupées du cristal, du verre et du vitrail",s:"Cristal verre vitrail",g:"DC",cap:0.1,fj:false},
  {i:1875,n:"Cabinets et cliniques vétérinaires, personnel salarié",s:"Cliniques vétérinaires",g:"DC",cap:0.33,fj:false,x:{notice:15,src:'accord du 30/06/2014 : prévenance 15 jours (25 % dès la 1re heure sinon)'}},
  {i:1880,n:"Négoce de l'ameublement",s:"Négoce ameublement",g:"DC",cap:0.33,fj:false},
  {i:1909,n:"Organismes de tourisme",s:"Organismes de tourisme",g:"DC",cap:0.33,fj:false,x:{rate1:0.2,rate2:0.3,src:'audit fonds droit 03/10/2026'}},
  {i:1938,n:"Industries de la transformation des volailles",s:"Transformation volailles",g:"DC",cap:0.1,fj:false},
  {i:1944,n:"Personnel navigant technique des exploitants d'hélicoptères",s:"Hélicoptères personnel navigant",g:"DC",cap:0.1,fj:false},
  {i:1951,n:"Cabinets ou entreprises d'expertises en automobile",s:"Expertise automobile",g:"DC",cap:0.1,fj:false},
  {i:1982,n:"Négoce et prestations de services dans les domaines médico-techniques",s:"Médico-technique négoce",g:"DC",cap:0.1,fj:false},
  {i:2021,n:"Golf",s:"Golf",g:"DC",cap:0.33,fj:false},
  {i:2060,n:"Chaînes de cafétérias et assimilés",s:"Cafétérias chaînes",g:"DC",cap:0.33,fj:false,x:{notice:3,src:'art. 13.6 : prévenance 3 jours ouvrés'}},
  {i:7025,n:"ETARF entreprises travaux et services agricoles ruraux forestiers",s:"Agriculture ETARF",g:"DC",cap:0.1,fj:false},
  {i:7502,n:"Mutualité sociale agricole",s:"MSA",g:"DC",cap:0.1,fj:false},
  {i:7503,n:"Distilleries coopératives viticoles",s:"Viticulture distillerie",g:"DC",cap:0.1,fj:false},
  {i:7508,n:"Maisons familiales rurales",s:"Enseignement rural",g:"DC",cap:0.1,fj:false},
  {i:7513,n:"Centres initiatives en milieu rural",s:"Développement rural",g:"DC",cap:0.1,fj:false},
  {i:7514,n:"Organismes de la Confédération paysanne",s:"Syndicat agricole",g:"DC",cap:0.1,fj:false},
  {i:3090,n:"Entreprises privées du spectacle vivant",s:"Spectacle vivant privé",g:"DC",cap:0.33,fj:false,x:{rate1:0.25,rate2:0.25,src:'audit fonds droit 03/10/2026'}},
  {i:3219,n:"Branche des salariés en portage salarial",s:"Portage salarial",g:"DC",cap:0.1,fj:true},
  {i:7017,n:"Parcs et jardins zoologiques",s:"Zoos parcs animaliers",g:"DC",cap:0.33,fj:false,x:{rate1:0.1,rate2:0.1,src:'art. 50 bis : +10 % jusqu\'au tiers'}},
  {i:3105,n:"Régies de quartier",s:"Régies de quartier",g:"DC",cap:0.1,fj:false},
  {i:3168,n:"Professions de la photographie",s:"Photographie",g:"DC",cap:0.3,fj:false,x:{rate1:0.25,rate2:0.25,notice:3,src:'art. 42 : prévenance 3 jours'}},
  {i:3210,n:"Banque Populaire",s:"Banque Populaire",g:"DC",cap:0.1,fj:false},
  {i:3212,n:"Cadres des travaux publics",s:"Travaux publics cadres",g:"DC",cap:0.1,fj:false},
  {i:3213,n:"Économistes de la construction et métreurs-vérificateurs",s:"Économistes construction",g:"DC",cap:0.1,fj:false},
  {i:3218,n:"Enseignement privé non lucratif",s:"Enseignement privé non lucratif",g:"DC",cap:0.1,fj:false},
  {i:3220,n:"Offices publics de l'habitat",s:"Offices publics habitat",g:"DC",cap:0.33,fj:false,x:{rate1:0.15,rate2:0.3,src:'audit fonds droit 03/10/2026'}},
  {i:3221,n:"Agences de presse (employés, techniciens, cadres)",s:"Agences de presse",g:"DC",cap:0.1,fj:false},
  {i:3223,n:"Transports et services maritimes, personnels navigants officiers",s:"Transports maritimes officiers",g:"DC",cap:0.1,fj:false},
  {i:3225,n:"Éditeurs de la presse magazine (fusionnée dans l'IDCC 3230)",s:"Presse magazine",g:"DC",cap:0.1,fj:false},
  {i:3228,n:"Armateurs de services de passages d'eau, personnel navigant",s:"Passages d'eau navigants",g:"DC",cap:0.1,fj:false},
  {i:3229,n:"Personnel sédentaire du transport de marchandises en navigation intérieure",s:"Navigation intérieure marchandises",g:"DC",cap:0.1,fj:false},
  {i:3232,n:"Agents de direction des organismes du régime général de sécurité sociale",s:"Sécu agents de direction",g:"DC",cap:0.1,fj:false},
  {i:3233,n:"Industrie de la fabrication des ciments",s:"Ciment fabrication",g:"DC",cap:0.1,fj:false},
  {i:3235,n:"Parfumerie sélective",s:"Parfumerie sélective",g:"DC",cap:0.1,fj:false},
  {i:3236,n:"Industrie et services nautiques",s:"Nautisme",g:"DC",cap:0.33,fj:false,x:{notice:3,src:'audit fonds droit 03/10/2026'}},
  {i:3241,n:"Télédiffusion",s:"Télédiffusion",g:"DC",cap:0.33,fj:false},
  {i:3242,n:"Presse quotidienne et hebdomadaire en régions",s:"Presse régionale",g:"DC",cap:0.33,fj:false,x:{rate1:0.15,rate2:0.15,src:'audit fonds droit 03/10/2026'}},
  {i:3245,n:"Opérateurs de voyages et guides",s:"Voyages guides",g:"DC",cap:0.1,fj:false},
  {i:214,n:"Presse Région parisienne ouvriers",s:"Presse Région parisienne ouvriers",g:"DC",cap:0.1,fj:false},
  {i:379,n:"Commerces Martinique",s:"Commerces Martinique",g:"DC",cap:0.1,fj:false},
  {i:440,n:"Sucrerie Réunion",s:"Sucrerie Réunion",g:"DC",cap:0.1,fj:false},
  {i:627,n:"Bâtiment TP ETAM La Réunion",s:"Bâtiment TP ETAM La Réunion",g:"DC",cap:0.1,fj:false},
  {i:749,n:"Bâtiment TP ouvriers Martinique",s:"Bâtiment TP ouvriers Martinique",g:"DC",cap:0.1,fj:false},
  {i:771,n:"Bâtiment TP Cadres La Réunion",s:"Bâtiment TP Cadres La Réunion",g:"DC",cap:0.1,fj:false},
  {i:901,n:"Boulangerie Martinique",s:"Boulangerie Martinique",g:"DC",cap:0.1,fj:false},
  {i:919,n:"Personnel des garages de la Martinique",s:"Personnel des garages de la Martinique",g:"DC",cap:0.1,fj:false},
  {i:1049,n:"Bâtiment TP ouvriers St Pierre Miquelon",s:"Bâtiment TP ouvriers St Pierre Miquelon",g:"DC",cap:0.1,fj:false},
  {i:1050,n:"Commerces St Pierre Miquelon",s:"Commerces St Pierre Miquelon",g:"DC",cap:0.1,fj:false},
  {i:1057,n:"Consignataire de navires Martinique",s:"Consignataire de navires Martinique",g:"DC",cap:0.1,fj:false},
  {i:1060,n:"Métallurgie Martinique",s:"Métallurgie Martinique",g:"DC",cap:0.1,fj:false},
  {i:1069,n:"Répartition pharmaceutique Martinique",s:"Répartition pharmaceutique Martinique",g:"DC",cap:0.1,fj:false},
  {i:1072,n:"Manutention portuaire St Pierre",s:"Manutention portuaire St Pierre",g:"DC",cap:0.1,fj:false},
  {i:1140,n:"Hôtels St Pierre Miquelon",s:"Hôtels St Pierre Miquelon",g:"DC",cap:0.1,fj:false},
  {i:1203,n:"Commerces services Guadeloupe",s:"Commerces services Guadeloupe",g:"DC",cap:0.1,fj:false},
  {i:1225,n:"Commerces la Réunion",s:"Commerces la Réunion",g:"DC",cap:0.1,fj:false},
  {i:1232,n:"Hôtellerie Guadeloupe",s:"Hôtellerie Guadeloupe",g:"DC",cap:0.1,fj:false},
  {i:1247,n:"Commerces de l'automobile la Réunion",s:"Commerces de l'automobile la Réunion",g:"DC",cap:0.1,fj:false},
  {i:1257,n:"Pharmacie d'officine Réunion",s:"Pharmacie d'officine Réunion",g:"DC",cap:0.1,fj:false},
  {i:1341,n:"Industrie agro alimentaires Réunion",s:"Industrie agro alimentaires Réunion",g:"DC",cap:0.1,fj:false},
  {i:1565,n:"Soins infirmiers à domicile Guadeloupe",s:"Soins infirmiers à domicile Guadeloupe",g:"DC",cap:0.1,fj:false},
  {i:1700,n:"Sucrerie distillerie Guadeloupe",s:"Sucrerie distillerie Guadeloupe",g:"DC",cap:0.1,fj:false},
  {i:1843,n:"Bâtiment cadres Région parisienne",s:"Bâtiment cadres Région parisienne",g:"DC",cap:0.1,fj:false},
  {i:1923,n:"Manutention portuaire Guadeloupe",s:"Manutention portuaire Guadeloupe",g:"DC",cap:0.1,fj:false},
  {i:1961,n:"Stations Service Guadeloupe",s:"Stations Service Guadeloupe",g:"DC",cap:0.1,fj:false},
  {i:1980,n:"Commissionnaires en douane Martinique",s:"Commissionnaires en douane Martinique",g:"DC",cap:0.1,fj:false},
  {i:2025,n:"Mines Guyane",s:"Mines Guyane",g:"DC",cap:0.1,fj:false},
  {i:2250,n:"Boulangerie pâtisserie de la Guyane",s:"Boulangerie pâtisserie de la Guyane",g:"DC",cap:0.1,fj:false},
  {i:2328,n:"Bâtiment TP ouvriers Guadeloupe",s:"Bâtiment TP ouvriers Guadeloupe",g:"DC",cap:0.1,fj:false},
  {i:2345,n:"Transport sanitaire en Martinique",s:"Transport sanitaire en Martinique",g:"DC",cap:0.1,fj:false},
  {i:2360,n:"Services de l'automobile Guyane",s:"Services de l'automobile Guyane",g:"DC",cap:0.1,fj:false},
  {i:2389,n:"Bâtiment TP ouvriers La Réunion",s:"Bâtiment TP ouvriers La Réunion",g:"DC",cap:0.1,fj:false},
  {i:2405,n:"Hospitalisation Guadeloupe",s:"Hospitalisation Guadeloupe",g:"DC",cap:0.1,fj:false},
  {i:2480,n:"Manutention portuaire Fort de France",s:"Manutention portuaire Fort de France",g:"DC",cap:0.1,fj:false},
  {i:2534,n:"Industrie sucrière et rhumière Martinique",s:"Industrie sucrière et rhumière Martinique",g:"DC",cap:0.1,fj:false},
  {i:2535,n:"Culture canne à sucre Martinique",s:"Culture canne à sucre Martinique",g:"DC",cap:0.1,fj:false},
  {i:2631,n:"Télédiffusion (accords CDD)",s:"Télédiffusion (accords CDD)",g:"DC",cap:0.1,fj:false},
  {i:2658,n:"Guides et accompagnateurs milieu amazonien",s:"Guides et accompagnateurs milieu amazonien",g:"DC",cap:0.1,fj:false},
  {i:2701,n:"Banques Guyane",s:"Banques Guyane",g:"DC",cap:0.1,fj:false},
  {i:2702,n:"Banques Martinique",s:"Banques Martinique",g:"DC",cap:0.1,fj:false},
  {i:2704,n:"Banques Guadeloupe St Martin",s:"Banques Guadeloupe St Martin",g:"DC",cap:0.1,fj:false},
  {i:2766,n:"Sécurité sociale des mines personnels non cadres",s:"Sécurité sociale des mines personnels non cadres",g:"DC",cap:0.1,fj:false},
  {i:2870,n:"Bâtiment TP ouvriers Guyane",s:"Bâtiment TP ouvriers Guyane",g:"DC",cap:0.1,fj:false},
  {i:2964,n:"Transport de proximité produits pétroliers Martinique",s:"Transport de proximité produits pétroliers Martinique",g:"DC",cap:0.1,fj:false},
  {i:3028,n:"Transports routiers de la Guadeloupe",s:"Transports routiers de la Guadeloupe",g:"DC",cap:0.1,fj:false},
  {i:3107,n:"Bâtiment TP ETAM Martinique",s:"Bâtiment TP ETAM Martinique",g:"DC",cap:0.1,fj:false},
  {i:3123,n:"Ambulances Guyane",s:"Ambulances Guyane",g:"DC",cap:0.1,fj:false},
  {i:3128,n:"BTP Industrie activités connexes Guyane - ETAM",s:"BTP Industrie activités connexes Guyane - ETAM",g:"DC",cap:0.1,fj:false},
  {i:3140,n:"Commerce Sces commerciaux HCR St Pierre et Miquelon",s:"Commerce Sces commerciaux HCR St Pierre et Miquelon",g:"DC",cap:0.1,fj:false},
  {i:3144,n:"Bâtiment TP ETAM Guadeloupe",s:"Bâtiment TP ETAM Guadeloupe",g:"DC",cap:0.1,fj:false},
  {i:3204,n:"Bâtiment TP ingénieurs et cadres Guyane",s:"Bâtiment TP ingénieurs et cadres Guyane",g:"DC",cap:0.1,fj:false},
  {i:3206,n:"Cabinets médicaux Martinique",s:"Cabinets médicaux Martinique",g:"DC",cap:0.1,fj:false},
  {i:3207,n:"Transports sanitaires de Guadeloupe",s:"Transports sanitaires de Guadeloupe",g:"DC",cap:0.1,fj:false},
  {i:5521,n:"Transports maritimes personnel navigant d'exécution",s:"Transports maritimes personnel navigant d'exécution",g:"DC",cap:0.1,fj:false},
  {i:5554,n:"Remorquage maritime officiers",s:"Remorquage maritime officiers",g:"DC",cap:0.1,fj:false},
  {i:5555,n:"Remorquage maritime navigant d'exécution",s:"Remorquage maritime navigant d'exécution",g:"DC",cap:0.1,fj:false},
  {i:1659,n:"Rouissage teillage du lin",s:"Lin rouissage teillage",g:"DC",cap:0.1,fj:false},
  {i:7001,n:"Coopératives et SICA bétail et viandes",s:"Coopératives agricoles bétail",g:"DC",cap:0.1,fj:false},
  {i:7004,n:"Coopératives laitières et unions de coopératives",s:"Coopératives laitières",g:"DC",cap:0.1,fj:false},
  {i:7009,n:"Entreprises d'accouvage et de sélection avicole",s:"Accouvage sélection avicole",g:"DC",cap:0.1,fj:false},
  {i:7010,n:"Personnel des élevages aquacoles",s:"Aquaculture élevage",g:"DC",cap:0.33,fj:false,x:{notice:3,src:'audit fonds droit 03/10/2026'}},
  {i:7019,n:"Conchyliculture",s:"Conchyliculture",g:"DC",cap:0.1,fj:false},
  {i:7020,n:"Réseau des centres d'économie rurale",s:"Centres économie rurale",g:"DC",cap:0.1,fj:false},
  {i:7026,n:"Activités hippiques",s:"Activités hippiques",g:"DC",cap:0.33,fj:false,x:{rate1:0.1,rate2:0.1,notice:3,src:'audit fonds droit 03/10/2026'}},
  {i:7027,n:"Conseil et service en élevage",s:"Conseil service élevage",g:"DC",cap:0.33,fj:false},
  {i:7028,n:"Coopératives agricoles et unions de coopératives",s:"Coopératives agricoles",g:"DC",cap:0.33,fj:false,x:{rate1:0.15,rate2:0.25,notice:3,src:'audit fonds droit 03/10/2026'}},
  {i:7501,n:"Caisses régionales du Crédit agricole",s:"Crédit agricole",g:"DC",cap:0.1,fj:false},
  {i:7520,n:"Salariés des établissements d'enseignement agricole privé",s:"Enseignement agricole privé",g:"DC",cap:0.1,fj:false},
  {i:2089,n:"Industrie des panneaux à base de bois",s:"Panneaux bois",g:"DC",cap:0.1,fj:false},
  {i:2098,n:"Personnel des prestataires de services du secteur tertiaire",s:"Prestataires services tertiaire",g:"DC",cap:0.33,fj:false,x:{notice:3,src:'art. 23.3 : prévenance 3 jours'}},
  {i:2128,n:"Mutualité",s:"Mutualité",g:"DC",cap:0.1,fj:false},
  {i:2147,n:"Entreprises des services d'eau et d'assainissement",s:"Eau assainissement",g:"DC",cap:0.33,fj:false},
  {i:2148,n:"Télécommunications",s:"Télécommunications",g:"DC",cap:0.33,fj:false},
  {i:2149,n:"Activités du déchet",s:"Déchet activités",g:"DC",cap:0.33,fj:false},
  {i:2150,n:"Personnels des sociétés anonymes et fondations d'HLM",s:"HLM sociétés anonymes",g:"DC",cap:0.1,fj:false},
  {i:2156,n:"Grands magasins et magasins populaires",s:"Grands magasins",g:"DC",cap:0.33,fj:false},
  {i:2190,n:"Missions locales et PAIO",s:"Missions locales PAIO",g:"DC",cap:0.1,fj:false},
  {i:2219,n:"Taxis",s:"Taxis",g:"DC",cap:0.1,fj:false},
  {i:2272,n:"Assainissement et maintenance industrielle",s:"Assainissement industriel",g:"DC",cap:0.1,fj:false},
  {i:2372,n:"Entreprises de la distribution directe",s:"Distribution directe",g:"DC",cap:0.33,fj:false},
  {i:2412,n:"Production de films d'animation",s:"Films d'animation production",g:"DC",cap:0.1,fj:false},
  {i:2420,n:"Cadres du bâtiment",s:"Bâtiment cadres",g:"DC",cap:0.1,fj:false},
  {i:2494,n:"Coopération maritime",s:"Coopération maritime",g:"DC",cap:0.33,fj:false,x:{rate1:0.1,rate2:0.1,notice:3,src:'audit fonds droit 03/10/2026'}},
  {i:2583,n:"Sociétés concessionnaires ou exploitantes d'autoroutes",s:"Autoroutes concessionnaires",g:"DC",cap:0.1,fj:false},
  {i:2603,n:"Praticiens-conseils du régime général de sécurité sociale",s:"Praticiens-conseils sécu",g:"DC",cap:0.1,fj:false},
  {i:2609,n:"Employés, techniciens et agents de maîtrise du bâtiment",s:"Bâtiment ETAM",g:"DC",cap:0.1,fj:false},
  {i:2614,n:"Employés, techniciens et agents de maîtrise des travaux publics",s:"Travaux publics ETAM",g:"DC",cap:0.1,fj:false},
  {i:2642,n:"Production audiovisuelle",s:"Production audiovisuelle",g:"DC",cap:0.1,fj:false},
  {i:2668,n:"Cadres supérieurs des sociétés de secours minières",s:"Secours minières cadres",g:"DC",cap:0.1,fj:false},
  {i:2697,n:"Personnels des structures associatives cynégétiques",s:"Chasse associations",g:"DC",cap:0.1,fj:false},
  {i:2768,n:"Pharmaciens du régime minier",s:"Pharmaciens régime minier",g:"DC",cap:0.1,fj:false},
  {i:2847,n:"Pôle Emploi",s:"Pôle Emploi",g:"DC",cap:0.1,fj:false},
  {i:2978,n:"Personnel salarié des agences de recherches privées",s:"Agences recherches privées",g:"DC",cap:0.1,fj:false},
];

// Statistiques : 94 CCN avec cap=0.33 | 328 CCN avec cap=0.10


const CCN_PARTIEL_API = {
  getAll()   { return CCN_PARTIEL_ALIASES; },

  getById(idcc, nom) {
    const id = parseInt(idcc);
    // 03/10/2026 : plusieurs entrées pour un même IDCC (3239 salarié / assistant maternel) : le nom tranche
    if (nom) { const n = CCN_PARTIEL_ALIASES.find(c => c.i === id && c.n === nom); if (n) return n; }
    return CCN_PARTIEL_ALIASES.find(c => c.i === id) || null;
  },

  getRules(idcc, nom) {
    const ccn = this.getById(idcc, nom);
    if (!ccn) return { cap:0.10, rate1:0.10, rate2:0.25, threshold:0.10, notice:7, avenantPossible:false, nom:'Droit commun', secteur:'autre' };
    const base = REGLES_HC[ccn.g] || REGLES_HC['DC'];
    const note = ccn.cap === 0.33
      ? (base.cap === 0.33 ? base.note : 'Accord de branche étendu — plafond 1/3 (Art. L3123-20)')
      : base.note;
    // Liste des groupes CCN avec accord de branche étendu permettant L3123-22 (avenant complément d'heures)
    const AVENANT_GROUPES = ['HCR','BOULAN329','COIF200','SECU329','PROP190','HOSPI130','ANIM70'];
    // 11/11/2026 : une convention peut aussi l'autoriser par son champ x (x.avenant, ex. IDCC 1801, avenant n° 56),
    // avec une majoration propre des heures de l'avenant (x.avenantMaj, 0 par défaut = taux normal).
    const avenantPossible = AVENANT_GROUPES.includes(ccn.g) || !!(ccn.x && ccn.x.avenant === true);
    // 03/10/2026 : exceptions propres a la convention (champ x), verifiees contre le texte
    // en vigueur (fonds droit) : cap, rate1, rate2, threshold, notice, tempsPlein, sansMajoration.
    const x = ccn.x || {};
    const out = { ...base, cap: ccn.cap, note, idcc: ccn.i, nom: ccn.n, secteur: ccn.s, groupe: ccn.g, avenantPossible, ...x };
    if (x.src) out.note = (x.note || base.note) + ' — ' + x.src;
    return out;
  },

  // Libellé du plafond des heures complémentaires (10 %, 1/5, 1/4, 30 %, 1/3, sans plafond)
  capLabel(cap, court) {
    const c = Number(cap) || 0.10;
    if (c >= 0.99) return court ? 'sans plafond' : 'pas de plafond conventionnel (jusqu\'au temps plein)';
    const pct = Math.round(c * 100) + '%';
    if (court) return pct;
    return pct + (c > 0.105 ? ' (accord de branche)' : ' (droit commun)');
  },

  search(term) {
    if (!term || term.length < 2) return [];
    const t = term.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // 04/10/2026 : anciennes conventions fusionnées dans l'IDCC 3239 (2111, 2395) → entrée 3239
    const RENV = [
      { ancien: 2111, nomAncien: 'Salariés du particulier employeur', cible: 'Particuliers employeurs emploi à domicile' },
      { ancien: 2395, nomAncien: 'Assistants maternels du particulier employeur', cible: 'Assistant(e) maternel(le) agréé(e) — particuliers employeurs' },
    ];
    const ren = [];
    RENV.forEach(r => {
      const na = r.nomAncien.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const ok = (/^\d{3,}$/.test(t) && String(r.ancien).startsWith(t)) || (t.length >= 4 && !/^\d+$/.test(t) && na.includes(t));
      const e = ok && CCN_PARTIEL_ALIASES.find(c => c.i === 3239 && c.n === r.cible);
      if (e) ren.push(Object.assign({}, e, { renvoi: r.ancien }));
    });
    const res = CCN_PARTIEL_ALIASES.filter(c => {
      const n = c.n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const s = c.s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return n.includes(t) || s.includes(t) || String(c.i).startsWith(term);
    }).filter(c => !ren.some(r => r.i === c.i && r.n === c.n));
    return ren.concat(res).slice(0, 40);
  },

  getSecteurs() {
    const seen = new Set(), out = [];
    CCN_PARTIEL_ALIASES.forEach(c => { if(!seen.has(c.s)){seen.add(c.s);out.push({id:c.s,label:c.s});} });
    return out;
  },

  getBySecteur(secteur) {
    return CCN_PARTIEL_ALIASES.filter(c => c.s === secteur);
  },

  getGroups() { return REGLES_HC; },
};

global.CCN_PARTIEL_API     = CCN_PARTIEL_API;
// 03/10/2026 : libellé d'un taux de majoration (0 % = « au taux normal », IDCC 3239)
global.M5_tauxTxt = function(r){ r = Number(r)||0; return r>0 ? 'à +'+Math.round(r*100)+'%' : 'au taux normal'; };
global.CCN_PARTIEL_ALIASES = CCN_PARTIEL_ALIASES;
global.REGLES_HC           = REGLES_HC;

}(typeof window !== 'undefined' ? window : global));
