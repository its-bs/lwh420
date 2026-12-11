/* Sober Steps: a 12 Step workbook for members of Alcoholics Anonymous, following the Big Book method.
   Format: see content/README.md. Unofficial. Every prompt here is written for this app in its own words.
   Page numbers point to Alcoholics Anonymous (the Big Book), Fourth Edition. AA World Services publishes its chapters
   free at aa.org; the app links to those PDFs rather than copying any text. */
(()=>{
const P=['Honesty','Hope','Faith','Courage','Integrity','Willingness','Humility','Brotherly Love','Justice','Perseverance','Spiritual Awareness','Service'];
const T={
res:{r:20,c:['I’m resentful at (person, institution or principle)','The cause: what they did',['It affects my…',['Self-esteem','Pride','Emotional security','Financial security','Ambitions','Personal relations','Sex relations']],['My part: where was I…',['Selfish','Dishonest','Self-seeking','Frightened','Inconsiderate']],'What I could have done instead']},
fear:{r:24,c:['I’m afraid of','Why I have this fear','How it affects my life today',['My part: did self-reliance fail me?',['Selfish','Dishonest','Self-seeking','Frightened']]]},
sex:{r:15,c:['Person','Where was I selfish, dishonest or inconsiderate?','Did I arouse jealousy, suspicion or bitterness?','Where was I at fault?','What should I have done instead?']},
amd:{r:15,c:['Person or institution',['Nature of the harm',['Emotional','Financial','Physical','Spiritual','Trust','Neglect']],'Exactly what I did',['Willingness',['Willing now','Becoming willing','Not yet']],'What I could do to set it right']}};
const nb=n=>['n',n];
/* S: [step, step text, [[section title, Big Book page or 0, [items]]]]. Item: string = question; ['w',word]; ['c',checkbox]; ['n',note]; ['t',tableKey] */
const S=[
[1,'We admitted we were powerless over alcohol—that our lives had become unmanageable.',[
['Getting Started',30,[['w','Powerless'],['w','Unmanageable'],nb('Read The Doctor’s Opinion and Chapters 1 to 3 of the Big Book (use the Book tab). Mark anything that sounds like you.'),'Which passages in the reading described my experience?']],
['My Drinking History',0,['When did I start drinking, and what did it do for me at first?','How did my drinking progress over time?','When did I first suspect I had a problem? What did I do about it?','What did my drinking look like in the last months before I stopped?','What brought me to AA?']],
['The Physical Allergy',0,['Once I had one drink, could I reliably predict how much I would drink? Give examples.','Describe times I ended up drinking far more than I planned.','What happened to me physically when I drank, and when I tried to stop?']],
['The Mental Obsession',30,['Describe times I picked up a drink after deciding not to. What was I thinking just before?','What “plans” did I make to control my drinking (switching drinks, only weekends, only at home)? How did they work?','After a period without drinking, what led me back?','Do I believe I can safely drink again? Why, or why not?']],
['Unmanageability',0,['How did drinking affect my family and relationships?','How did it affect my work, money and health?','Where am I restless, irritable or discontented even when I’m not drinking?','In what areas is my life still unmanageable today?']],
['Admitting It',0,['Am I convinced that I am an alcoholic? What convinces me?','What does being powerless over alcohol mean to me?',['c','I have talked about my First Step with my sponsor.']]]]],
[2,'Came to believe that a Power greater than ourselves could restore us to sanity.',[
['Getting Started',44,[['w','Believe'],['w','Sanity'],nb('Read Chapter 4, We Agnostics.'),'What in the reading spoke to me?']],
['Lack of Power',45,['If my own willpower couldn’t keep me sober, what power could?','What does the idea of a power greater than myself bring up for me?']],
['My Old Ideas',0,['What did I believe, or disbelieve, about God when I arrived?','Which of those beliefs have helped me, and which have got in the way?','Am I willing to set aside old ideas and keep an open mind? What would that look like?']],
['Evidence',0,['What have I seen happen in other AA members’ lives that I can’t explain by willpower alone?','Where have I already experienced help I didn’t arrange myself?','What could a power greater than myself be for me right now?']],
['Restoration',0,['What did insanity look like in my drinking?','What would being restored to sanity look like for me?','Do I now believe that a Power greater than myself could restore me to sanity?']]]],
[3,'Made a decision to turn our will and our lives over to the care of God as we understood Him.',[
['Getting Started',60,[['w','Decision'],['w','Will'],['w','Care'],nb('Read Chapter 5, How It Works, up to the start of the inventory.')]],
['Running the Show',60,['In what ways have I tried to run the show, like an actor directing everyone else?','What happened when people and events didn’t follow my script?','How has self-centredness caused my troubles?']],
['The Decision',62,['What does turning my will and my life over to the care of God, as I understand God, mean to me?','What am I afraid of in making this decision?','What do I hope will change?']],
['Third Step Prayer',63,[nb('The Big Book offers a Third Step prayer (tap the 📖 button). Many members say it with their sponsor.'),'What in this prayer feels right to me? What, if anything, do I struggle with?','Write a version of my own, in my own words.',['c','I have taken the Third Step with my sponsor or on my own in prayer.']]]]],
[4,'Made a searching and fearless moral inventory of ourselves.',[
['Getting Started',63,[['w','Inventory'],['w','Moral'],['w','Fearless'],nb('Read pages 63 to 71. Talk with your sponsor about how you will approach the inventory. Write a little every day.')]],
['Resentments',64,[nb('List everyone and everything you resent: people, institutions and principles. Fill in column one all the way down first, then column two, and so on.'),['t','res']]],
['Looking at Resentments Differently',66,['What happens to me when I hold on to a resentment?','Can I see the people I resent as people who are also struggling? Write about one of them.','Looking at the “my part” column, what patterns do I see?']],
['Fears',67,[nb('List your fears, then fill in each column top to bottom.'),['t','fear'],'Which fears show up most often?']],
['Sex Conduct',68,[nb('Review your conduct in relationships honestly. The aim is not shame but a sane and sound ideal for the future.'),['t','sex'],'What ideal do I want to work toward in my relationships?']],
['Anything Else',0,['Are there harms, secrets or other things not covered above that I need to include?']],
['Assets',0,['What good qualities do I have?','What have I done well, in drinking or in sobriety?']]]],
[5,'Admitted to God, to ourselves, and to another human being the exact nature of our wrongs.',[
['Getting Started',72,[['w','Exact'],['w','Nature'],['w','Admit'],nb('Read Chapter 6, Into Action, pages 72 to 75.')]],
['Preparing',73,['Why does the Big Book say I need to share my inventory with another person?','Who will I share it with? Why them?','What am I afraid of, and what might help?']],
['After Sharing',75,[['c','I shared my inventory, holding nothing back.'],['c','I spent quiet time afterwards reviewing what I had done.'],'How did I feel after sharing?','What did I learn about the exact nature of my wrongs?']]]],
[6,'Were entirely ready to have God remove all these defects of character.',[
['Getting Started',76,[['w','Entirely'],['w','Ready'],['w','Defect']]],
['My Defects',0,['List the defects of character that showed up in my inventory.','For each, give a recent example of it in action.','What does each defect cost me and others?']],
['Becoming Ready',76,['Which defects am I still holding on to? What do they do for me?','What would my life look like without them?','If I am not ready to let go of something, am I willing to become willing?']]]],
[7,'Humbly asked Him to remove our shortcomings.',[
['Getting Started',76,[['w','Humbly'],['w','Shortcoming']]],
['Humility',0,['What does humility mean to me now?','How is humility different from thinking badly of myself?']],
['Asking',76,[nb('The Big Book offers a Seventh Step prayer on page 76. Use it, or your own words.'),'Write my own Seventh Step request.',['c','I have humbly asked for my shortcomings to be removed.']]],
['Living It',0,['When a defect comes up, what can I do instead?','What am I noticing about my defects since taking this Step?']]]],
[8,'Made a list of all persons we had harmed, and became willing to make amends to them all.',[
['Getting Started',76,[['w','Harm'],['w','Amends'],['w','Willing']]],
['The List',76,[nb('Start from your Fourth Step inventory. List everyone you harmed. Don’t worry yet about how you will make the amends.'),['t','amd']]],
['Becoming Willing',0,['Whom am I reluctant to make amends to, and why?','Is a resentment standing in the way? Can I pray for that person?','What would help me become willing?']]]],
[9,'Made direct amends to such people wherever possible, except when to do so would injure them or others.',[
['Getting Started',76,[['w','Direct'],['w','Injure'],nb('Read pages 76 to 84.')]],
['Planning',77,['For each person, what will I say and do? Go through it with my sponsor.','Which amends could harm someone if made directly? What will I do instead?','Are there debts to repay? What is my plan?']],
['Making Amends',0,['Which amends have I made? How did each go?','What did I learn from them?']],
['The Promises',83,['Which of the changes described on pages 83 to 84 am I starting to see in my life?']]]],
[10,'Continued to take personal inventory and when we were wrong promptly admitted it.',[
['Getting Started',84,[['w','Continued'],['w','Promptly'],nb('Read pages 84 to 85. The Inventory tab holds a nightly review you can use for this Step.')]],
['Spot-Check Inventory',84,['When I notice selfishness, dishonesty, resentment or fear during the day, what do I do?','Who can I call when I need to talk something over?','When did I last admit I was wrong straight away? How did it go?']],
['Staying in Fit Spiritual Condition',85,['What does fit spiritual condition look like for me day to day?','What daily actions keep me there?']]]],
[11,'Sought through prayer and meditation to improve our conscious contact with God as we understood Him, praying only for knowledge of His will for us and the power to carry that out.',[
['Getting Started',85,[['w','Prayer'],['w','Meditation'],['w','Conscious contact'],nb('Read pages 85 to 88.')]],
['At Night',86,['How do I review my day at bedtime?','What do I do with what I find?']],
['On Awakening',86,['How do I start my day?','How do I ask for direction when I’m unsure what to do?']],
['Through the Day',87,['When I feel agitated or doubtful during the day, what helps me pause?','How has my conscious contact with my Higher Power changed since I got sober?']]]],
[12,'Having had a spiritual awakening as the result of these Steps, we tried to carry this message to alcoholics, and to practice these principles in all our affairs.',[
['Getting Started',89,[['w','Awakening'],['w','Message'],nb('Read Chapter 7, Working With Others.')]],
['Spiritual Awakening',0,['What has changed in me as a result of working these Steps?','How would I describe my spiritual experience or awakening?']],
['Working With Others',89,['How do I carry the message to other alcoholics?','What service do I do in my home group or in AA?','What is my experience as a sponsor or sponsee?']],
['Practising the Principles',0,[nb('For each Step, write how you practise its principle today and where you could grow.'),...P.map((p,i)=>`Step ${i+1}: ${p}`)]]]]];
/* Daily inventory: mode 0 = yes/no, 1 = yes/no + "how/what", 2 = text */
const D=[['Did I stay sober today?',0],['Did I ask for help this morning, and give thanks tonight?',0],['Did I go to a meeting or talk with another alcoholic?',0],['Did I talk to my sponsor?',0],['Did I read any AA literature?',0],['Was I resentful today? At whom?',1],['Was I selfish? How?',1],['Was I dishonest? How?',1],['Was I afraid? Of what?',1],['Do I owe anyone an apology?',1],['Have I kept something to myself that I should talk over with someone?',1],['Was I kind and loving toward everyone?',0],['Was I thinking mostly of myself, or of what I could do for others?',1],['Did I do something for someone else today? What?',1],['What could I have done better?',2],['What am I grateful for today?',2]];
const JF=[['a1','Morning: ask for help staying sober today and for direction in your thinking'],['a2','Evening: review your day and give thanks'],['a3','Spend 5 to 10 minutes in prayer or meditation'],['a4','Read a few pages of the Big Book'],['a5','Go to a meeting'],['a6','Call your sponsor'],['a7','Call another alcoholic, especially a newcomer'],['a8','Write three things you are grateful for'],['a9','Do a kind act without being found out'],['a10','Take care of your body: eat, rest, move']].map(([id,q])=>({id,q,m:0}));
const BB='https://www.aa.org/sites/default/files/';
window.WB={
 id:'sobersteps',backupApp:'sobersteps-workbook',backupFile:'Sober-Steps',version:1,
 name:'Sober Steps',short:'Sober Steps',tagline:'12 Step workbook for AA members',cleanWord:'sober',
 jft:{title:'Just for Today',tab:'Today'},
 daily:{title:'Nightly Review',note:'A Step Ten and Eleven review of your day. Not part of your Step progress. Progress, not perfection.'},
 P,T,S,D,JF,
 book:{mode:'links',title:'The Big Book',tab:'Book',
  intro:'AA World Services publishes the Big Book free on aa.org, one PDF per chapter. Tap a chapter to open it. The 📖 buttons on each Step open the right chapter at the right page.',
  stepPages:[30,44,60,63,72,76,76,76,76,84,85,89],
  /* [title, url, first printed page, last printed page] */
  links:[['The Doctor’s Opinion',BB+'2021-11/en_bigbook_foreworddoctorsopinion.pdf'],['1. Bill’s Story',BB+'2021-11/en_bigbook_chapt1.pdf',1,16],['2. There Is a Solution',BB+'2021-11/en_bigbook_chapt2.pdf',17,29],['3. More About Alcoholism',BB+'2021-11/en_bigbook_chapt3.pdf',30,43],['4. We Agnostics',BB+'2021-11/en_bigbook_chapt4.pdf',44,57],['5. How It Works',BB+'2021-11/en_bigbook_chapt5.pdf',58,71],['6. Into Action',BB+'2021-11/en_bigbook_chapt6.pdf',72,88],['7. Working With Others',BB+'2026-10/en_bigbook_chapt7.pdf',89,103],['8. To Wives',BB+'2021-11/en_bigbook_chapt8.pdf',104,121],['9. The Family Afterward',BB+'2021-11/en_bigbook_chapt9.pdf',122,135],['10. To Employers',BB+'2021-11/en_bigbook_chapt10.pdf',136,150],['11. A Vision for You',BB+'2021-11/en_bigbook_chapt11.pdf',151,164],['Appendix II: Spiritual Experience',BB+'2021-11/en_bigbook_appendiceii.pdf',567,568]],
  extra:[['All Big Book chapters and stories (aa.org)','https://www.aa.org/the-big-book'],['Twelve Steps and Twelve Traditions (aa.org)','https://aa.org/twelve-steps-twelve-traditions']]},
 about:'Sober Steps is an unofficial workbook made by members, for members. It is not AA Conference-approved literature and is not affiliated with Alcoholics Anonymous or AA World Services. The prompts are written for this app. Page links open Alcoholics Anonymous, Fourth Edition, © AA World Services, on aa.org.'};
})();
