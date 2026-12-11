/* Clean Steps: a 12 Step workbook for members of Narcotics Anonymous. Format: see content/README.md
   Unofficial. Every prompt here is written for this app in its own words. It does not reproduce the NA Step Working
   Guides or the Basic Text, which are © NA World Services, all rights reserved. Page numbers point to the Basic Text,
   Sixth Edition, which the member adds from their own copy. */
(()=>{
const P=['Honesty','Hope','Faith','Courage','Integrity','Willingness','Humility','Brotherly Love','Justice','Perseverance','Spiritual Awareness','Service'];
const T={
res:{r:20,c:['Who or what I resent (person, group, institution or idea)','What happened','How it hurt or threatened me',['What it touched in me',['Self-worth','Safety','Money or security','Relationships','Sexuality','Plans and goals','Pride']],['My part',['Selfish','Dishonest','Fearful','Inconsiderate','Self-seeking','Controlling']],'What I see about myself now']},
fear:{r:20,c:['What I am afraid of','Where the fear comes from','How it shows up in my life today',['How I have reacted to it',['Using','Running or hiding','Controlling','Lying','Anger','People-pleasing']],'What trusting my Higher Power could look like']},
rel:{r:15,c:['Person or relationship','What I wanted from them','How I behaved',['What drove it',['Fear','Selfishness','Dishonesty','Jealousy','Loneliness','Need for approval']],'Who was hurt, and how','What I would like to do differently']},
amd:{r:15,c:['Person, group or myself',['Kind of harm',['Emotional','Physical','Financial','Spiritual','Trust','Neglect']],'What I did',['How ready I am',['Ready now','Soon','Not yet','Need to talk to my sponsor']],'What setting it right might look like']}};
const nb=n=>['n',n];
/* S: [step, step text, [[section title, Basic Text page or 0, [items]]]]. Item: string = question; ['w',word]; ['c',checkbox]; ['n',note]; ['t',tableKey] */
const S=[
[1,'We admitted that we were powerless over our addiction, that our lives had become unmanageable.',[
['Getting Started',19,[['w','Powerless'],['w','Addiction'],['w','Unmanageable'],'Which parts of the reading in the Basic Text stood out to me, and why?']],
['My Story of Using',0,['When and how did I first use, and what was going on in my life then?','What did drugs give me at the start that I felt I was missing?','How did my using change over the years: what I used, how much, how often, and why?','When did using stop being fun, and why did I keep going?','What did my last period of using look like, day to day?','What brought me to Narcotics Anonymous?']],
['The Disease of Addiction',0,['Addiction is more than the drugs. What obsessive thinking do I recognise in myself, about drugs or anything else?','What compulsive behaviour have I seen in myself, where I kept doing something even once I wanted to stop?','How has self-centredness shown up in my life?','Are there other things (food, sex, money, people, screens, work) I have used the way I used drugs? How?']],
['Seeing Through Denial',0,['What did I tell myself to explain away my using?','Have I compared myself to other addicts to prove I wasn’t “that bad”? Give an example.','Who tried to tell me I had a problem, and how did I react?','What problems did I blame on other people, on bad luck, or on circumstances?','Am I still holding on to any “maybe I could…” thoughts about using? What are they?']],
['Powerlessness',0,['List the ways I tried to control or limit my using. What happened each time?','When did I use even though I had promised myself or someone else that I wouldn’t?','What did I lose, or risk losing, because I could not stop?','Where else in my life am I powerless today?','What does admitting powerlessness mean to me, in my own words?']],
['Unmanageability',0,['How did my using affect my relationships?','How did it affect my work, school, money and housing?','How did it affect my health, body and mind?','Have I been in danger, or put others in danger, because of my using? Describe it.','Which parts of my life still feel unmanageable now that I am clean?']],
['Surrender and Acceptance',0,['What is the difference between giving up and surrendering?','What reservations, if any, do I still have about staying clean?','What would accepting that I am an addict make possible for me?','What can I do today to support my surrender: meetings, calls, reading, writing?','Am I ready to admit that I am powerless over my addiction and that my life has become unmanageable? What does that feel like?']]]],
[2,'We came to believe that a Power greater than ourselves could restore us to sanity.',[
['Getting Started',23,[['w','Believe'],['w','Sanity'],['w','Restore'],'What did I take away from the reading on this Step?']],
['Hope',0,['Where have I seen recovery working in other members’ lives?','What has changed in me since I started coming to meetings, even a little?','What do I hope my life could look like clean?']],
['Insanity',0,['Describe times I did the same thing again and again and expected a different result.','When have I made choices that made no sense to anyone but me at the time?','What is the most insane thing I did to keep using or to get more?','Where do I still see this kind of thinking in my life today?']],
['Coming to Believe',0,['What did I believe about God, a Higher Power or spirituality when I was growing up?','What gets in the way of believing in a Power greater than myself?','What does the group, or the fellowship, show me about a power greater than myself?','What evidence have I seen that something beyond my own will is helping me stay clean?']],
['A Power of My Own Understanding',0,['If I could design a Higher Power that would actually help me, what would it be like?','What qualities would I want that Power to have?','Can I let go of old ideas that don’t work for me? Which ones?','How can I start to rely on this Power, one day at a time?']],
['Restored to Sanity',0,['What would sanity look like in my day-to-day life?','Where have I already started to be restored?','Do I believe I can be restored to sanity? Why, or why not yet?']]]],
[3,'We made a decision to turn our will and our lives over to the care of God as we understood Him.',[
['Getting Started',25,[['w','Decision'],['w','Will'],['w','Care'],['w','Trust']]],
['Self-Will',0,['How has running my life on my own will worked out for me?','Where do I try hardest to control people, places and outcomes?','What happens inside me when things don’t go my way?']],
['Making a Decision',0,['What does it mean to me to turn my will and my life over to the care of a Higher Power?','What am I afraid I will lose if I make this decision?','What do I hope to gain?','How is making the decision different from carrying it out perfectly?']],
['Trust and Faith',0,['Where in my life is it easiest to trust my Higher Power? Where is it hardest?','How do I know the difference between my will and my Higher Power’s will?','What small actions can I take each day that show I have made this decision?']],
['Making It Mine',0,[nb('Many members say a prayer or make a simple statement when they take this Step, alone or with their sponsor. Talk with your sponsor about how you want to do this.'),'Write, in your own words, what you want to say to your Higher Power as you take this Step.',['c','I have talked about this Step with my sponsor.'],['c','I have made my decision.']]]]],
[4,'We made a searching and fearless moral inventory of ourselves.',[
['Getting Started',27,[['w','Searching'],['w','Fearless'],['w','Moral'],['w','Inventory'],nb('Before you start, talk with your sponsor about how to approach this inventory. Write regularly, even if only for a few minutes. If old memories become overwhelming, reach out to your sponsor or another member straight away.')]],
['Resentments',0,[nb('List the people, groups, institutions and ideas you resent. Fill in one column all the way down before starting the next. Look for patterns rather than blame.'),['t','res'],'What patterns do I see in my resentments?']],
['Fears',0,[nb('List what you are afraid of, large or small. Then fill in each column top to bottom.'),['t','fear'],'Which fears run my life the most?']],
['Relationships and Sex',0,[nb('List the important relationships in your life, past and present, including sexual ones. Be honest and kind with yourself.'),['t','rel'],'What do I want my relationships to be like in recovery?']],
['Guilt and Shame',0,['What am I carrying guilt about: things I did, or failed to do?','What do I feel ashamed of about who I am?','Which of these are really mine to own, and which were done to me?']],
['Hurts Done to Me',0,[nb('If you have been abused or badly hurt, you do not have to write it all at once. Go gently and talk to your sponsor. Some members also find professional help valuable.'),'Is there anything that was done to me that still affects how I live today?','How have I coped with it, and how has that coping affected my life?']],
['Secrets',0,['Is there anything I have never told anyone? Write it down, or at least write that it exists.','What do I fear would happen if it were known?']],
['Assets',0,['What do I like about myself?','What strengths have helped me survive and get to recovery?','What good have others seen in me?','Which of my strengths do I want to grow?']]]],
[5,'We admitted to God, to ourselves, and to another human being the exact nature of our wrongs.',[
['Getting Started',31,[['w','Admit'],['w','Exact'],['w','Nature'],['w','Wrongs']]],
['Looking at Patterns',0,['Reading back through my inventory, what patterns keep showing up?','What is the exact nature of my wrongs: what drives them underneath the behaviour?']],
['Fears About Sharing',0,['What am I afraid of about sharing my inventory with another person?','Who will I share it with, and why do I trust them?','Is there anything I am tempted to leave out? What would help me include it?']],
['Admitting',0,[['c','I have admitted my wrongs to my Higher Power.'],['c','I have honestly admitted them to myself.'],['c','I have shared my inventory with my sponsor or another trusted person.'],'How did I feel after sharing?','What did I learn that I couldn’t see on my own?']]]],
[6,'We were entirely ready to have God remove all these defects of character.',[
['Getting Started',34,[['w','Entirely'],['w','Ready'],['w','Defect'],['w','Character']]],
['Naming My Defects',0,['List the defects of character I found in Steps Four and Five, with a short description of each.','Give a recent example of acting on each one.','How do these defects affect me and the people around me?']],
['Becoming Ready',0,['Which defects am I glad to be rid of?','Which defects do I secretly still find useful, and what do they get me?','What would my life look like without them?','What stands between me and being entirely ready?']],
['Strengths Behind Defects',0,['Can I see a strength hiding behind any of my defects? (For example, stubbornness and determination.)','What spiritual principle is the opposite of each defect, and how could I practise it?']]]],
[7,'We humbly asked Him to remove our shortcomings.',[
['Getting Started',35,[['w','Humbly'],['w','Shortcoming'],['w','Ask']]],
['Humility',0,['What is the difference between humility and humiliation for me?','Where in my life do I most need humility?','How can I see myself accurately: not better and not worse than others?']],
['Asking',0,[nb('Many members ask in prayer, in writing, or in a quiet moment each day. Talk with your sponsor about what works for you.'),'How will I ask my Higher Power to remove my shortcomings?','Write my own request, in my own words.']],
['Practising',0,['When a defect shows up, what can I do in the moment instead?','What happened when I acted differently, even once?','How do I respond to myself when a shortcoming comes back?']]]],
[8,'We made a list of all persons we had harmed, and became willing to make amends to them all.',[
['Getting Started',37,[['w','Harm'],['w','Amends'],['w','Willing'],'Look again at the word willing from Step Six. Has its meaning grown for you?']],
['Making the List',0,[nb('Use your Fourth Step inventory to help. Include anyone you harmed, including yourself where it fits. Don’t worry yet about how you will make amends.'),['t','amd']]],
['Becoming Willing',0,['Whom am I unwilling to make amends to, and why?','What resentments are getting in the way of my willingness?','Are there amends that might hurt someone else if I made them? Note them for my sponsor.','What would help me become willing to make amends to everyone on my list?']],
['Forgiveness',0,['Who do I need to forgive, and how would forgiving help me?','What do I need to forgive myself for?']]]],
[9,'We made direct amends to such people wherever possible, except when to do so would injure them or others.',[
['Getting Started',40,[['w','Direct'],['w','Injure'],['w','Restitution']]],
['Planning Amends',0,[nb('Go through your list with your sponsor before you begin. Plan what you will say, keep it simple, and focus on your own part.'),'Which amends can I make now? Which need to wait, and why?','Which amends could harm someone if I made them directly? What could I do instead?','How can I make amends to people I cannot find, or who have died?']],
['Making Amends',0,['Which amends have I made so far, and how did each one go?','What did I learn from making amends?','Have I made amends to myself? What does that look like in practice?']],
['Living Amends',0,['What changes in my behaviour will show the people in my life that I have changed?','Are there ongoing amends I need to keep making, such as repaying money or being present for family?']]]],
[10,'We continued to take personal inventory and when we were wrong promptly admitted it.',[
['Getting Started',42,[['w','Continue'],['w','Promptly'],['w','Admit']]],
['A Daily Habit',0,[nb('The Inventory tab holds a short daily check-in you can use for this Step.'),'When during the day can I take a few minutes to look at how I am doing?','What signs tell me that I am drifting back into old behaviour?']],
['Admitting Promptly',0,['When was the last time I was wrong and admitted it quickly? How did it go?','What stops me from admitting I am wrong?','How do I handle it when someone else is wrong?']],
['Balance',0,['Am I also noticing what I am doing well? List some recent examples.','How can I keep this Step from turning into self-punishment?']]]],
[11,'We sought through prayer and meditation to improve our conscious contact with God as we understood Him, praying only for knowledge of His will for us and the power to carry that out.',[
['Getting Started',44,[['w','Prayer'],['w','Meditation'],['w','Conscious'],['w','Contact']]],
['Prayer',0,['How do I pray, or talk to my Higher Power, today?','What does praying only for knowledge of my Higher Power’s will, and the power to carry it out, mean to me?','How has my idea of prayer changed since I came to NA?']],
['Meditation',0,['What kinds of meditation or quiet time have I tried? Which work for me?','What gets in the way of a regular practice, and what could help?','What do I notice in myself on days I make time for quiet?']],
['Conscious Contact',0,['When have I felt connected to my Higher Power?','How do I sense what my Higher Power’s will is for me?','What helps me carry it out?']]]],
[12,'Having had a spiritual awakening as a result of these steps, we tried to carry this message to addicts, and to practice these principles in all our affairs.',[
['Getting Started',49,[['w','Awakening'],['w','Message'],['w','Principle']]],
['Spiritual Awakening',0,['How have I changed since I started working the Steps?','What does a spiritual awakening mean to me?','What do other people notice about me now?']],
['Carrying the Message',0,['How do I carry the message of recovery today?','What service do I do, or could I do, in my home group or the wider fellowship?','What is my experience of sponsorship, either being sponsored or sponsoring?']],
['Practising the Principles',0,[nb('For each Step, write how you practise its principle today and where you could grow.'),...P.map((p,i)=>`Step ${i+1}: ${p}`)]],
['Moving Forward',0,['What do I want to keep working on?','What am I grateful for in my recovery today?']]]]];
/* Daily inventory: mode 0 = yes/no, 1 = yes/no + "how/what", 2 = text */
const D=[['Did I stay clean today?',0],['Did I ask my Higher Power for help today?',0],['Did I go to a meeting or talk with another member?',0],['Did I speak to my sponsor?',0],['Did I read any NA literature?',0],['Which Steps did I practise today?',2],['Was I honest in what I said and did?',0],['Was I resentful? If so, at whom?',1],['Was I afraid? If so, of what?',1],['Was I selfish or self-seeking? How?',1],['Did I try to control people or situations?',0],['Did I isolate or hide my feelings?',0],['Was I patient and kind with others?',0],['Did I take care of my body: food, rest, movement?',0],['Did I help someone without expecting anything back? How?',1],['Did I notice any thoughts about using? What did I do with them?',1],['Was I wrong today? Did I admit it promptly?',1],['Do I owe anyone an amends?',1],['What am I grateful for today?',2],['What could I do differently tomorrow?',2]];
const JF=[['n1','Morning: ask your Higher Power to help you stay clean today'],['n2','Evening: give thanks for a clean day'],['n3','Spend 5 to 10 minutes in quiet time, prayer or meditation'],['n4','Read a page of the Basic Text or a daily meditation'],['n5','Go to a meeting'],['n6','Call your sponsor'],['n7','Call or message another member, especially a newcomer'],['n8','Write three things you are grateful for'],['n9','Do something kind for someone without being asked'],['n10','Look after your body: eat, rest, move']].map(([id,q])=>({id,q,m:0}));
window.WB={
 id:'cleansteps',backupApp:'cleansteps-workbook',backupFile:'Clean-Steps',version:1,
 name:'Clean Steps',short:'Clean Steps',tagline:'12 Step workbook for NA members',cleanWord:'clean',
 P,T,S,D,JF,
 book:{mode:'own',title:'Basic Text',tab:'Book',off:27,
  intro:'Page links point to the Narcotics Anonymous Basic Text, Sixth Edition. NA World Services sells it as an eBook. If you have a PDF copy, add it here.',
  buy:'https://na.org/purchase-na-literature/purchase-elit/',
  stepPages:[19,23,25,27,31,34,35,37,40,42,44,49],
  readingsNote:'Chapters of the Basic Text that are good companions to Step work.',
  readings:[['Who Is an Addict?',3],['What Is the NA Program?',9],['Why Are We Here?',13],['How It Works',17],['What Can I Do?',54],['The Twelve Traditions',60],['Recovery and Relapse',77],['We Do Recover',87],['Just for Today: Living the Program',93],['More Will Be Revealed',101]],
  extra:[['NA recovery literature (free pamphlets)','https://na.org/literature/'],['Just for Today pamphlet','https://na.org/?p=751']]},
 about:'Clean Steps is an unofficial workbook made by members, for members. It is not NA Conference-approved literature and is not affiliated with Narcotics Anonymous or NA World Services. The prompts are written for this app; for the fellowship’s own guide, use the NA Step Working Guides alongside your sponsor. Page links refer to the Basic Text, Sixth Edition, © NA World Services.'};
})();
