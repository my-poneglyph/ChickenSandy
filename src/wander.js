/* Who you meet on the map, and what they have to say.

   Three locals stroll about in every land. Each has a line or two: a hint
   about the boss, a nudge toward the golden eggs, or just the news. Lines are
   in the order of the land's `folk` list in worlds.js.                    */
window.CS = window.CS || {};
(function (CS) {
  'use strict';
  CS.CHATTER = {
    farm: [
      ['Morning, chef! Follow the cobbles and you cannot get lost.', 'Well. You can. But it is a very nice place to be lost in.'],
      ['Baa. Bertha hides golden eggs all over the farm. Three of them.', 'Find all three and that old chest by the barn pops open.'],
      ['The Duchess likes it simple. No fuss, no frills, and heaps of it.']],
    city: [
      ['Mind your head. The sky is a ceiling down here.', 'The Mayor wants every sandwich piled as high as his hat.'],
      ['I saw something golden glinting round the back of City Hall. Did not touch it. Honest!'],
      ['The road out of town goes down to the swamp. Mind your good shoes.']],
    swamp: [
      ['Ribbit. That little boat goes across the sea to the beach. Paddle in the pale water all you like, chickens float, but the dark blue is DEEP.'],
      ['The Big Frog says a fairy called Gossamer turned him into a frog. Ribbit. He says he used to be a captain.', 'I said, what is wrong with being a frog?'],
      ['Old eggs, golden ones, sunk in the reeds. Ribbit. Three, I counted.']],
    candy: [
      ['Please do not lick the scenery. We have only just grown it back.'],
      ['The King splats caramel on things. Give it a few seconds and it lets go.'],
      ['I am sweet all the way through! There is an egg up high, where the sugar drifts.']],
    beach: [
      ['Click click! Best view on the shore is from right up in the air. Jump, then flap!'],
      ['Stella Maris orders four courses at once, but she never minds waiting for them.'],
      ['I buried something golden, and then I forgot where. It was near something big.']],
    forest: [
      ['Shh. The trees are listening. They like you, I think.', 'The boat by the shore sails to the great dry land. Sand, then snow, then thunder. Pack a scarf AND a hat.'],
      ['When the Count squeaks, a ghost comes and sits on a station. Whooo would do such a thing?', 'It only wants company. Give it a few seconds and it drifts off.'],
      ['When the pumpkins grin, look behind them. That is where shiny things hide.']],
    desert: [
      ['Phew! Hold your jump and you will glide. It is much cooler up there.'],
      ['The Queen reads every sandwich twice. Match the ticket exactly.'],
      ['Three golden eggs under three golden dunes. That is not even a riddle.']],
    ice: [
      ['Waddle, do not run! Actually, you are quite good at both.'],
      ['Sir Scoops says he wants it hot. He is made of ice cream. We worry about him.'],
      ['There is a chest near the palace. It will not open for less than three eggs.']],
    thunder: [
      ['Those peaks go right up into the storm. The volcano has an island all to itself, over the sea. Take the boat, if you dare.'],
      ['Billy makes everything faster. Your fryers too! Keep an eye on them.'],
      ['The lightning lit up something gold the other night. Up on a slope, it was.']],
    fire: [
      ['Do not paddle in the orange pools. I mean it. Hot hot hot!'],
      ['The Duchess likes everything spicy. Even her pudding.'],
      ['Look, a rainbow! It goes all the way up. You can walk on it, truly.']],
    clouds: [
      ['If you fall off the edge, hold your jump. It is a long and lovely way down.'],
      ['Madame Gossamer has not slept a wink. The princess is her own little girl, you know.'],
      ['Is that a frog? Is that a SPACESHIP? Both?', 'She is out there, chef, on the other side of the galaxy. When it is quiet we can hear her singing.']],
    galaxy: [
      ['GREETINGS, ROUND YELLOW ONE. THE EMPEROR IS HUNGRY. HE IS ALWAYS HUNGRY.'],
      ['She waves at everyone who comes up here. She is waving at you now. Look up!'],
      ['Three eggs orbit this rock. Well. They sit on it. But the rock is in orbit.']]
  };
})(window.CS);
