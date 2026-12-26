/* What changes by the calendar: every day has its own pose, its own quiet session and its own challenges.
   Everyone sees the same ones on the same date, by their own clock.

   To change the wording, edit the lists below. Each pose's key and its number of steps must match
   the drawings in pose.js. To add a day of challenges, add another block with exactly three.

   The lists are used in the order written the first time through. After that they are reshuffled for
   every new round, and so are the three challenges inside each day. The quiet sessions come in a new
   order every week. */
(function(){
'use strict';

const POSES=[
  {key:'mountain',name:'Mountain pose',sanskrit:'Tadasana',
    steps:['Stand with your feet hip-width apart.','Spread your toes and press both feet into the floor.','Lift your chest, let your shoulders drop and grow tall.'],
    easier:'Stand with your back lightly against a wall.'},
  {key:'warrior2',name:'Warrior II',sanskrit:'Virabhadrasana II',
    steps:['Stand tall.','Step your feet wide apart.','Turn your left foot out and stretch your arms out at shoulder height.','Bend your left knee over your ankle and look over your left hand.','Straighten up and change sides.'],
    easier:'Take a shorter step and keep your hands on your hips.'},
  {key:'seat',name:'Easy seat',sanskrit:'Sukhasana',
    steps:['Sit down and cross your legs.','Rest your hands on your knees.','Grow tall through your back and let your shoulders drop.'],
    easier:'Sit on a cushion, or on a chair with your feet flat.'},
  {key:'sidebend',name:'Standing side bend',sanskrit:'',
    steps:['Stand tall with your feet hip-width apart.','Reach both arms up.','Lean gently to your right.','Come back to the middle.','Lean gently to your left.'],
    easier:'Reach one arm up at a time and keep the other hand on your hip.'},
  {key:'goddess',name:'Goddess pose',sanskrit:'Utkata Konasana',
    steps:['Stand tall.','Step your feet wide and turn your toes out.','Bring your palms together at your chest.','Bend your knees in line with your toes.'],
    easier:'Bend your knees less and rest your hands on your thighs.'},
  {key:'child',name:'Child’s pose',sanskrit:'Balasana',
    steps:['Kneel, with your hands on your thighs.','Sit back towards your heels.','Fold forward and walk your hands along the floor.','Rest your forehead down and let your shoulders soften.'],
    easier:'Put a cushion under your forehead, or between your hips and heels.'},
  {key:'tree',name:'Tree pose',sanskrit:'Vrksasana',
    steps:['Stand tall and shift your weight on to your right leg.','Rest your left heel on your right ankle, toes on the floor.','Slide your foot up to your calf or inner thigh, never on your knee.','Bring your palms together at your chest.','Lower your foot and change sides.'],
    easier:'Keep your toes on the floor and one hand on a wall.'},
  {key:'chair',name:'Chair pose',sanskrit:'Utkatasana',
    steps:['Stand with your feet hip-width apart.','Reach your arms forward and up.','Send your hips back and start to bend your knees.','Sit a little lower, with your weight in your heels.'],
    easier:'Bend your knees less and keep your hands on your hips.'},
  {key:'lunge',name:'Low lunge',sanskrit:'Anjaneyasana',
    steps:['Start on your hands and knees.','Step one foot forward, between your hands.','Lift your chest and rest your hands on your front thigh.','Come back to hands and knees, then change sides.'],
    easier:'Put a folded towel under your back knee and hold on to a steady chair.'},
  {key:'downdog',name:'Downward dog',sanskrit:'Adho Mukha Svanasana',
    steps:['Start on your hands and knees.','Tuck your toes under.','Lift your hips up and back.','Keep your knees a little bent and let your head relax.'],
    easier:'Put your hands on a wall, step back and fold from your hips.',
    note:'Skip this one if you’ve been told not to put your head below your heart.'}
];

/* The day's challenges. Each day has a theme and three things to do, notice or ask: a title, then a line about it.
   The page adds the pose of the day before them and the quiet few minutes after them, which makes five.
   They are for looking inward and belong to no one religion. */
const DAYS=[
  {theme:'Who’s here?',things:[
    ['Catch one thought','Notice a thought as it arrives, and watch it leave. Who was watching?'],
    ['Finish the sentence “I am…”','Write five endings. Which one feels most like you today?'],
    ['Say your own name slowly','Then sit for a minute with the one who heard it.']]},
  {theme:'Enough',things:[
    ['Count what you once wished for','Write down three things you have today that you used to hope for.'],
    ['Taste the first three bites','No talking, no scrolling. Just the food.'],
    ['Give one thing away','Something you don’t use, to someone who will.']]},
  {theme:'This moment',things:[
    ['Wash one cup, and only that','Feel the water. Let everything else wait.'],
    ['Ask “Where am I right now?”','Three times today. Here, or somewhere in your head?'],
    ['Watch the sky for five minutes','Don’t photograph it, and never look straight at the sun.']]},
  {theme:'Let go',things:[
    ['Write down what you’re holding','One worry or one grudge. Then tear up the page.'],
    ['Wait one breath before you reply','Do it in one conversation today, and see what changes.'],
    ['Clear one small space','A drawer, a shelf, a chair. Notice how it feels to look at.']]},
  {theme:'Thank you',things:[
    ['Thank someone properly','Tell them what they did, and what it meant to you.'],
    ['Look at your hands','Name three things they did for you today.'],
    ['Find a helper you’ve never met','Who grew your food, or drove your bus? Wish them well.']]},
  {theme:'Listen',things:[
    ['Sit in silence for five minutes','No music, no phone. Notice how full silence is.'],
    ['Let someone finish','In one conversation, only listen. Don’t plan your answer.'],
    ['Ask “What do I need right now?”','Write down the first honest answer.']]},
  {theme:'Everything changes',things:[
    ['Look at an old photo of yourself','What has changed since then? What hasn’t?'],
    ['Watch something fade','The light at the end of the day, or the steam rising off your chai.'],
    ['Remember a worry that passed','It felt big once. Where is it now?']]},
  {theme:'Connected',things:[
    ['Trace your food back','Pick one thing on your plate. Who planted it, carried it, cooked it?'],
    ['Stand under a tree','You breathe out, it breathes in. Stay for ten breaths.'],
    ['Do one kindness in secret','Tell nobody. Notice how that feels.']]},
  {theme:'What matters',things:[
    ['Name three things that matter most','Then look at how you spent yesterday. Do they match?'],
    ['Give ten minutes to one of them','Today, before the day gets away from you.'],
    ['Say one honest no, or one honest yes','Mean it, and be kind about it.']]},
  {theme:'Kind eyes',things:[
    ['Talk to yourself like a friend','Catch one harsh thought and say it again, gently.'],
    ['Wish three strangers a good day','Silently, as they pass.'],
    ['Forgive something small','A late reply, a jumped queue, your own mistake.']]},
  {theme:'Wonder',things:[
    ['Find something you’ve never noticed','On a street or in a room you know by heart.'],
    ['Ask a question with no answer','Why is there anything at all? Enjoy not knowing.'],
    ['Look up tonight','Find one star, or the moon. Its light travelled all the way to you.']]},
  {theme:'Be honest',things:[
    ['Notice when you say “I’m fine”','Were you? You only have to tell yourself.'],
    ['Write one page nobody will read','Don’t fix the spelling. Don’t stop to think.'],
    ['Tell someone something kind and true','Something you’ve felt for a while and never said.']]},
  {theme:'Slow',things:[
    ['Walk slowly for five minutes','Feel your heel land, then your toes.'],
    ['Wait without your phone','In the next queue or lift, just stand there and look around.'],
    ['Ask “What’s the hurry?”','When you notice yourself rushing today, ask where to.']]},
  {theme:'Home',things:[
    ['Put a hand on your chest','Feel it rise and fall ten times. This is where you live.'],
    ['Thank the place you live in','Do one small thing to look after it.'],
    ['Find where you feel most at ease','A person, a place, a corner of your room. Spend a minute there, or picture it.']]}
];

/* The quiet few minutes: one guided meditation a day, each with a recording in assets/voice (the key is the file's name).
   They all start with getting comfortable and five slow breaths, go to the forest, and come back to warm palms.
   Each line is the words, how many seconds it lasts with the quiet after it, how many of those are spoken, and a mark:
   'in' and 'out' move the flame, 'forest' and 'home' bring up the trees and take them away again.
   The recordings say exactly these words at exactly these times, so a change here needs a new recording too.
   Music and voice were made for this site. The birds, stream and wind are public domain (CC0) recordings by
   kvgarlic, gluckose and felix.blume on freesound.org. */
const CALM=[
  {key:'river',name:'By the river',about:'Sit beside the water and let it carry something away.',lines:[
    ['Hello, and welcome. Before we begin, find a comfortable spot, and sit down, or lie down, whichever feels better.',22.64,15.64],
    ['For the next few minutes, there’s nowhere else you need to be. Let your hands rest, and gently close your eyes.',12.48,7.48],
    ['Feel the bed, or the chair, or the floor, holding you up. Let your shoulders drop. Let your jaw go soft.',14.03,8.03],
    ['Now, let’s breathe together.',3.78,1.78],
    ['Breathe in, through your nose.',5.2,1.83,'in'],
    ['And breathe out, slowly, through your mouth.',7,2.41,'out'],
    ['Breathe in. Let your belly fill.',5.4,2.14,'in'],
    ['And breathe out. Let your shoulders fall.',7,2.63,'out'],
    ['Breathe in, nice and deep.',5.2,1.96,'in'],
    ['And breathe out, all the way.',7,1.85,'out'],
    ['Breathe in the quiet.',5.2,1.38,'in'],
    ['And breathe out the day.',7,1.47,'out'],
    ['One more time. Breathe in.',5.6,2.03,'in'],
    ['And breathe out, and let it all go.',7.5,2.17,'out'],
    ['Lovely. Now let your breath find its own easy pace. And as it does, let everything around you begin to fade.',14.61,9.61],
    ['Imagine that you’re standing at the edge of a forest. It’s calm here, and it’s safe. You can hear birds, and somewhere close by, a river.',19.35,10.35,'forest'],
    ['Start walking towards the sound of the water. The ground is soft under your feet, and you’re in no hurry at all.',15.91,7.91],
    ['Here’s the river. It’s clear, and shallow, and you can see smooth stones at the bottom.',14.81,6.81],
    ['Find a flat rock beside it, warm from the sun, and sit down.',12.46,4.46],
    ['Put your hand in the water. It’s cool, and it moves gently between your fingers.',16.19,6.19],
    ['Now, pick up a fallen leaf. If there’s a worry on your mind, let the leaf carry it for you.',14.42,7.42],
    ['Set it on the water, and watch it float away. Past the stones. Around the bend. And out of sight.',23.45,11.45],
    ['There’s nothing left to do now. Just sit, and listen to the river.',24.57,4.57],
    ['In a moment, it’ll be time to come back. Take one last look around your forest. It’ll be here whenever you need it.',16.3,10.3],
    ['Now let the trees grow faint, and come back to where you are. Feel the air on your skin, and what’s holding you up.',14.67,8.67,'home'],
    ['Take one deep breath in.',5.2,1.74,'in'],
    ['And let it go.',6.5,1.07,'out'],
    ['Now, rub your palms together. A little faster, until they feel warm.',12.89,5.89],
    ['Rest your warm palms over your eyes. Feel the heat, and the dark.',13.43,5.43],
    ['And now, slowly lower your hands, and open your eyes.',8.77,3.77],
    ['Welcome back. Be gentle with yourself today.',16.27,4.27]]},
  {key:'trees',name:'Among tall trees',about:'Lean on something old and steady for a while.',lines:[
    ['Hello. It’s good to have you here. Before we start, sit down or lie down, in a comfortable spot.',20.48,13.48],
    ['Take a moment to settle in. And when you’re ready, close your eyes.',10.62,5.62],
    ['Notice where your body touches the bed, or the chair, or the floor. Let it take your weight.',13.2,7.2],
    ['Now, let’s breathe together for a little while.',4.69,2.69],
    ['Breathe in, slowly, through your nose.',5.2,2.45,'in'],
    ['And breathe out, nice and long.',7,2.21,'out'],
    ['Breathe in. Feel your chest rise.',5.4,2.28,'in'],
    ['And breathe out. Feel it settle.',7,2.14,'out'],
    ['Breathe in, a little deeper.',5.2,1.77,'in'],
    ['And breathe out, a little slower.',7,1.94,'out'],
    ['Breathe in some calm.',5.2,1.45,'in'],
    ['And breathe out whatever is heavy.',7,2.14,'out'],
    ['One last time. Breathe in.',5.6,2.17,'in'],
    ['And breathe out, and let go.',7.5,1.86,'out'],
    ['Beautiful. Let your breathing look after itself now. The world around you grows soft, and slowly drifts away.',14.29,9.29],
    ['Imagine you’re in a forest. Tall trees, soft ground, clean air. There are birds singing above you, and a river flowing nearby.',19.58,10.58,'forest'],
    ['Walk slowly between the trees. They’re tall, and very old, and they’ve never once been in a hurry.',15.27,7.27],
    ['Choose one that you like. Go up to it, and rest your palm against the bark.',13.54,5.54],
    ['Feel how rough it is, and how steady. It has stood through every storm, and it’s still here.',16.23,7.23],
    ['Now sit down, and lean your back against it. Let the tree hold you up.',14.48,5.48],
    ['Imagine roots growing down from you, deep into the cool earth. With every breath out, you feel a little more steady.',20.68,8.68],
    ['Look up. The leaves are moving in the breeze, and small pieces of sky are shining through.',17.3,7.3],
    ['Stay here a while. Let yourself be as still as the tree.',24.36,4.36],
    ['Slowly, it’s time to leave the forest. Say a quiet thank you to it. You can come back whenever you like.',15.45,9.45],
    ['Let the birds and the river fade away. You’re back where you began. Feel your body, resting and comfortable.',15.44,9.44,'home'],
    ['Take one deep breath in.',5.2,1.74,'in'],
    ['And let it go.',6.5,1.14,'out'],
    ['Now, rub your palms together. A little faster, until they feel warm.',12.97,5.97],
    ['Rest your warm palms over your eyes. Feel the heat, and the dark.',13.51,5.51],
    ['And now, slowly lower your hands, and open your eyes.',8.93,3.93],
    ['Welcome back. Be gentle with yourself today.',16.18,4.18]]},
  {key:'clearing',name:'The sunlit clearing',about:'Lie down in warm grass and watch a cloud go by.',lines:[
    ['Hello, and welcome. Before we begin, find somewhere comfortable to sit, or to lie down.',20.51,13.51],
    ['Put everything down for a few minutes. Your plans, your worries, your day. They can all wait. Let your eyes close.',14.39,9.39],
    ['Soften your forehead. Soften your jaw. And let your hands grow heavy.',13.25,7.25],
    ['Now, follow my voice, and breathe with me.',4.82,2.82],
    ['Breathe in, through your nose.',5.2,1.81,'in'],
    ['And breathe out, slowly, through your mouth.',7,2.46,'out'],
    ['Breathe in. Let your belly fill.',5.4,2.17,'in'],
    ['And breathe out. Let your shoulders fall.',7,2.52,'out'],
    ['Breathe in, nice and deep.',5.2,1.95,'in'],
    ['And breathe out, all the way.',7,1.85,'out'],
    ['Breathe in the quiet.',5.2,1.34,'in'],
    ['And breathe out the day.',7,1.51,'out'],
    ['One more time. Breathe in.',5.6,2.04,'in'],
    ['And breathe out, and let it all go.',7.5,2.18,'out'],
    ['That’s it. Let your breath go quiet. Now, in your mind, picture a small wooden gate in front of you.',13.64,8.64],
    ['You push it open, and you’re in a forest. Everything is green, and calm. Listen to the birds. Listen to the river.',19.58,10.58,'forest'],
    ['Follow the light through the trees. It’s brighter up ahead, and a little warmer.',13.59,5.59],
    ['You step out into a clearing. Soft grass, small white flowers, and a wide open sky.',15.29,7.29],
    ['Lie down in the grass. It’s dry, and soft, and it holds you easily.',13.9,5.9],
    ['Feel the sun on your face. Let the warmth move down, through your neck, your chest, your belly.',17.33,7.33],
    ['And on, through your legs, all the way to your toes.',12.46,3.46],
    ['Above you, one white cloud is drifting by. If a thought comes, put it on the cloud, and let it drift on.',22.12,8.12],
    ['Rest here, in the warm grass. Nobody needs you for anything.',25.01,5.01],
    ['In a moment, it’ll be time to come back. Take one last look around your forest. It’ll be here whenever you need it.',16.42,10.42],
    ['Now let the trees grow faint, and come back to where you are. Feel the air on your skin, and what’s holding you up.',14.65,8.65,'home'],
    ['Take one deep breath in.',5.2,1.74,'in'],
    ['And let it go.',6.5,1.07,'out'],
    ['Now, rub your palms together. A little faster, until they feel warm.',12.94,5.94],
    ['Rest your warm palms over your eyes. Feel the heat, and the dark.',13.45,5.45],
    ['And now, slowly lower your hands, and open your eyes.',8.75,3.75],
    ['Welcome back. Be gentle with yourself today.',16.04,4.04]]},
  {key:'path',name:'The forest path',about:'Walk barefoot, slowly, with nowhere to get to.',lines:[
    ['Hello, and welcome. Before we begin, find a comfortable spot, and sit down, or lie down, whichever feels better.',22.65,15.65],
    ['For the next few minutes, there’s nowhere else you need to be. Let your hands rest, and gently close your eyes.',12.54,7.54],
    ['Feel the bed, or the chair, or the floor, holding you up. Let your shoulders drop. Let your jaw go soft.',14.21,8.21],
    ['Now, let’s breathe together.',3.78,1.78],
    ['Breathe in, slowly, through your nose.',5.2,2.36,'in'],
    ['And breathe out, nice and long.',7,2.15,'out'],
    ['Breathe in. Feel your chest rise.',5.4,2.3,'in'],
    ['And breathe out. Feel it settle.',7,2.14,'out'],
    ['Breathe in, a little deeper.',5.2,1.71,'in'],
    ['And breathe out, a little slower.',7,1.94,'out'],
    ['Breathe in some calm.',5.2,1.49,'in'],
    ['And breathe out whatever is heavy.',7,2.11,'out'],
    ['One last time. Breathe in.',5.6,2.19,'in'],
    ['And breathe out, and let go.',7.5,1.79,'out'],
    ['Lovely. Now let your breath find its own easy pace. And as it does, let everything around you begin to fade.',14.46,9.46],
    ['Imagine that you’re standing at the edge of a forest. It’s calm here, and it’s safe. You can hear birds, and somewhere close by, a river.',19.4,10.4,'forest'],
    ['There’s a narrow path in front of you. Take off your shoes, and step on to it.',12.7,5.7],
    ['Feel the earth under your bare feet. It’s cool, and soft, and covered in old leaves.',14.81,6.81],
    ['Walk slowly. Breathe in as you lift your foot. Breathe out as you put it down.',17.1,8.1],
    ['Run your fingers over the ferns as you pass. They’re still wet with dew.',13.77,5.77],
    ['Stop for a moment, and smell the air. Wet earth, and green leaves, and rain from last night.',17.7,7.7],
    ['A small bird lands on a branch, just ahead. Stand still, and let it sing to you.',18.27,6.27],
    ['There’s nowhere this path has to take you. It’s enough to be walking.',24.89,4.89],
    ['Slowly, it’s time to leave the forest. Say a quiet thank you to it. You can come back whenever you like.',15.72,9.72],
    ['Let the birds and the river fade away. You’re back where you began. Feel your body, resting and comfortable.',15.28,9.28,'home'],
    ['Take one deep breath in.',5.2,1.77,'in'],
    ['And let it go.',6.5,1.14,'out'],
    ['Now, rub your palms together. A little faster, until they feel warm.',13.04,6.04],
    ['Rest your warm palms over your eyes. Feel the heat, and the dark.',13.42,5.42],
    ['And now, slowly lower your hands, and open your eyes.',8.74,3.74],
    ['Welcome back. Be gentle with yourself today.',16.07,4.07]]},
  {key:'waterfall',name:'The hidden waterfall',about:'Let cool water wash the day off your shoulders.',lines:[
    ['Hello. It’s good to have you here. Before we start, sit down or lie down, in a comfortable spot.',20.41,13.41],
    ['Take a moment to settle in. And when you’re ready, close your eyes.',10.52,5.52],
    ['Notice where your body touches the bed, or the chair, or the floor. Let it take your weight.',13.01,7.01],
    ['Now, let’s breathe together for a little while.',4.64,2.64],
    ['Breathe in, through your nose.',5.2,1.83,'in'],
    ['And breathe out, slowly, through your mouth.',7,2.48,'out'],
    ['Breathe in. Let your belly fill.',5.4,2.11,'in'],
    ['And breathe out. Let your shoulders fall.',7,2.51,'out'],
    ['Breathe in, nice and deep.',5.2,1.94,'in'],
    ['And breathe out, all the way.',7,1.77,'out'],
    ['Breathe in the quiet.',5.2,1.38,'in'],
    ['And breathe out the day.',7,1.45,'out'],
    ['One more time. Breathe in.',5.6,2.1,'in'],
    ['And breathe out, and let it all go.',7.5,2.13,'out'],
    ['Beautiful. Let your breathing look after itself now. The world around you grows soft, and slowly drifts away.',14.27,9.27],
    ['Imagine you’re in a forest. Tall trees, soft ground, clean air. There are birds singing above you, and a river flowing nearby.',19.5,10.5,'forest'],
    ['Walk a little deeper into the trees. The sound of water is getting closer.',13.72,5.72],
    ['And there it is, a small waterfall, tumbling down over dark, shining rocks.',13.7,5.7],
    ['Come and stand nearby. Feel the fine, cool mist on your face, and on your arms.',15.67,6.67],
    ['Cup your hands, and let them fill with water. Splash a little on your face.',15,6],
    ['Now imagine the water washing over your shoulders. All the tiredness of the day runs down, and away.',19.16,8.16],
    ['Watch it join the river, and disappear. You don’t need to go after it.',15.84,5.84],
    ['Sit down on the bank, feeling clean, and light. Let the water do all the talking.',26.29,6.29],
    ['In a moment, it’ll be time to come back. Take one last look around your forest. It’ll be here whenever you need it.',16.42,10.42],
    ['Now let the trees grow faint, and come back to where you are. Feel the air on your skin, and what’s holding you up.',14.61,8.61,'home'],
    ['Take one deep breath in.',5.2,1.77,'in'],
    ['And let it go.',6.5,1.07,'out'],
    ['Now, rub your palms together. A little faster, until they feel warm.',12.8,5.8],
    ['Rest your warm palms over your eyes. Feel the heat, and the dark.',13.41,5.41],
    ['And now, slowly lower your hands, and open your eyes.',8.77,3.77],
    ['Welcome back. Be gentle with yourself today.',16.15,4.15]]},
  {key:'dawn',name:'First light',about:'Watch the morning arrive, one tree at a time.',lines:[
    ['Hello, and welcome. Before we begin, find somewhere comfortable to sit, or to lie down.',20.53,13.53],
    ['Put everything down for a few minutes. Your plans, your worries, your day. They can all wait. Let your eyes close.',14.21,9.21],
    ['Soften your forehead. Soften your jaw. And let your hands grow heavy.',13.45,7.45],
    ['Now, follow my voice, and breathe with me.',4.83,2.83],
    ['Breathe in, slowly, through your nose.',5.2,2.4,'in'],
    ['And breathe out, nice and long.',7,2.16,'out'],
    ['Breathe in. Feel your chest rise.',5.4,2.3,'in'],
    ['And breathe out. Feel it settle.',7,2.16,'out'],
    ['Breathe in, a little deeper.',5.2,1.79,'in'],
    ['And breathe out, a little slower.',7,1.94,'out'],
    ['Breathe in some calm.',5.2,1.49,'in'],
    ['And breathe out whatever is heavy.',7,2.11,'out'],
    ['One last time. Breathe in.',5.6,2.16,'in'],
    ['And breathe out, and let go.',7.5,1.83,'out'],
    ['That’s it. Let your breath go quiet. Now, in your mind, picture a small wooden gate in front of you.',13.7,8.7],
    ['You push it open, and you’re in a forest. Everything is green, and calm. Listen to the birds. Listen to the river.',19.38,10.38,'forest'],
    ['It’s very early, and the sun is only just rising. There’s a soft mist between the trees.',14.99,6.99],
    ['Find a fallen log, covered in moss, and sit down. Rest your hands on it. It’s as soft as a blanket.',17.12,8.12],
    ['Now watch the light arrive. First, it touches the tops of the trees.',13.53,5.53],
    ['Then it slides down the trunks, slowly, turning everything gold.',12.46,4.46],
    ['And now it reaches you. Feel it warm your hands, and then your heart.',16,6],
    ['Listen to the birds, waking up one by one. They’re not worried about today. They’re just singing.',22.18,8.18],
    ['Breathe in this new morning. It’s all yours.',23.76,3.76],
    ['Slowly, it’s time to leave the forest. Say a quiet thank you to it. You can come back whenever you like.',15.55,9.55],
    ['Let the birds and the river fade away. You’re back where you began. Feel your body, resting and comfortable.',15.4,9.4,'home'],
    ['Take one deep breath in.',5.2,1.74,'in'],
    ['And let it go.',6.5,1.05,'out'],
    ['Now, rub your palms together. A little faster, until they feel warm.',13.01,6.01],
    ['Rest your warm palms over your eyes. Feel the heat, and the dark.',13.4,5.4],
    ['And now, slowly lower your hands, and open your eyes.',8.75,3.75],
    ['Welcome back. Be gentle with yourself today.',16.12,4.12]]},
  {key:'pool',name:'The still pool',about:'Watch the ripples spread, and the water settle.',lines:[
    ['Hello, and welcome. Before we begin, find a comfortable spot, and sit down, or lie down, whichever feels better.',22.52,15.52],
    ['For the next few minutes, there’s nowhere else you need to be. Let your hands rest, and gently close your eyes.',12.46,7.46],
    ['Feel the bed, or the chair, or the floor, holding you up. Let your shoulders drop. Let your jaw go soft.',14.11,8.11],
    ['Now, let’s breathe together.',3.78,1.78],
    ['Breathe in, through your nose.',5.2,1.81,'in'],
    ['And breathe out, slowly, through your mouth.',7,2.45,'out'],
    ['Breathe in. Let your belly fill.',5.4,2.11,'in'],
    ['And breathe out. Let your shoulders fall.',7,2.59,'out'],
    ['Breathe in, nice and deep.',5.2,1.96,'in'],
    ['And breathe out, all the way.',7,1.85,'out'],
    ['Breathe in the quiet.',5.2,1.38,'in'],
    ['And breathe out the day.',7,1.47,'out'],
    ['One more time. Breathe in.',5.6,2.1,'in'],
    ['And breathe out, and let it all go.',7.5,2.17,'out'],
    ['Lovely. Now let your breath find its own easy pace. And as it does, let everything around you begin to fade.',14.64,9.64],
    ['Imagine that you’re standing at the edge of a forest. It’s calm here, and it’s safe. You can hear birds, and somewhere close by, a river.',19.43,10.43,'forest'],
    ['Follow the river as it slows down. It’s opening out, into a quiet pool.',14.02,6.02],
    ['Kneel beside it, and look. The water is so still that it holds the whole sky.',15.35,6.35],
    ['Drop in one small pebble. Watch the circles grow wider, and wider. And then, the water is still again.',20.84,9.84],
    ['Your mind can do that too. A thought drops in. The circles spread. And it settles.',20.37,8.37],
    ['Dip your feet in the water. It’s cool, and gentle, and it asks nothing of you.',16.72,6.72],
    ['Look at your reflection. Give yourself a small, kind smile.',14.91,4.91],
    ['Now just rest here, beside the water. As still as the pool.',25.03,5.03],
    ['In a moment, it’ll be time to come back. Take one last look around your forest. It’ll be here whenever you need it.',16.28,10.28],
    ['Now let the trees grow faint, and come back to where you are. Feel the air on your skin, and what’s holding you up.',14.58,8.58,'home'],
    ['Take one deep breath in.',5.2,1.71,'in'],
    ['And let it go.',6.5,1.15,'out'],
    ['Now, rub your palms together. A little faster, until they feel warm.',12.88,5.88],
    ['Rest your warm palms over your eyes. Feel the heat, and the dark.',13.5,5.5],
    ['And now, slowly lower your hands, and open your eyes.',8.89,3.89],
    ['Welcome back. Be gentle with yourself today.',16.14,4.14]]}
];

/* ---------- The calendar ---------- */
/* Days are counted from 1 January 1970, a Thursday, by the visitor's own date. Weeks start on Monday. */
const dayNumber=d=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
const weekNumber=day=>Math.floor((day+3)/7);
const FIRST_DAY=Date.UTC(2026,11,23)/864e5,FIRST_WEEK=weekNumber(FIRST_DAY);

/* The same seed always gives the same order, so nobody's page needs to remember anything */
function shuffled(list,seed){
  let s=seed>>>0;
  const rnd=()=>{s=s+0x6D2B79F5>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const a=list.slice();
  for(let i=a.length-1;i>0;i--){const k=Math.floor(rnd()*(i+1));[a[i],a[k]]=[a[k],a[i]]}
  return a;
}
/* The order for one round. Nothing from the last `gap` places of a round comes up in the first `gap` of the next. */
function round(count,number,gap,salt){
  let order=Array.from({length:count},(_,i)=>i);
  for(let r=1;r<=number;r++){
    const recent=order.slice(-gap),before=order.join();let next,tries=0;
    do next=shuffled(order,r*1009+salt+tries*7919);while(tries++<500&&(next.join()===before||next.slice(0,gap).some(i=>recent.includes(i))));
    order=next;
  }
  return order;
}
const place=(n,count)=>({number:Math.max(0,Math.floor(n/count)),index:((n%count)+count)%count});

window.DAILY={
  POSES,DAYS,CALM,dayNumber,
  pose(day){const p=place(day-FIRST_DAY,POSES.length);return POSES[round(POSES.length,p.number,3,11)[p.index]]},
  calm(day){return CALM[round(CALM.length,Math.max(0,weekNumber(day)-FIRST_WEEK),2,37)[(day+3)%7]]},
  challenges(day){
    const p=place(day-FIRST_DAY,DAYS.length),set=DAYS[round(DAYS.length,p.number,4,23)[p.index]];
    return{theme:set.theme,things:p.number?shuffled(set.things,day*31+5):set.things};
  }
};
})();
