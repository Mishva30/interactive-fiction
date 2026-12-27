import { prisma } from '../src/db.js';

async function main() {
  const existing = await prisma.story.findFirst({
    where: { title: 'The Locked Cellar' },
  });

  if (existing) {
    console.log('Seed story already exists, skipping.');
    return;
  }

  const story = await prisma.story.create({
    data: {
      title: 'The Locked Cellar',
      summary: 'You wake up in a dark cellar and must find a way out.',
      published: false,
    },
  });

  const cellar = await prisma.scene.create({
    data: {
      storyId: story.id,
      title: 'The Cellar',
      body: 'It is pitch black and damp. You have a single matchbox in your pocket.',
    },
  });

  const litCellar = await prisma.scene.create({
    data: {
      storyId: story.id,
      title: 'The Lit Cellar',
      body: 'The match flickers. You spot a dusty wooden table and narrow stairs leading up.',
    },
  });

  const heavyDoor = await prisma.scene.create({
    data: {
      storyId: story.id,
      title: 'The Heavy Door',
      body: 'Your hands find a thick oak door with a rusty handle.',
    },
  });

  const ironKey = await prisma.scene.create({
    data: {
      storyId: story.id,
      title: 'The Iron Key',
      body: 'On the dusty table sits a heavy iron key. It looks like it fits the cellar door.',
    },
  });

  const attic = await prisma.scene.create({
    data: {
      storyId: story.id,
      title: 'The Attic',
      body: 'The stairs open into a dusty attic. Moonlight shines through an unlocked skylight.',
    },
  });

  const corridor = await prisma.scene.create({
    data: {
      storyId: story.id,
      title: 'The Corridor',
      body: 'The oak door swings open into a cold stone hallway smelling of rain.',
    },
  });

  const rooftop = await prisma.scene.create({
    data: {
      storyId: story.id,
      title: 'The Rooftop',
      body: 'You climb out onto the tiles and down the fire escape into the quiet street. You escaped!',
      isEnding: true,
    },
  });

  const gardenGate = await prisma.scene.create({
    data: {
      storyId: story.id,
      title: 'The Garden Gate',
      body: 'You follow the breeze through an overgrown garden and push open the unlocked gate. You are free!',
      isEnding: true,
    },
  });

  await prisma.choice.createMany({
    data: [
      { fromSceneId: cellar.id, toSceneId: litCellar.id, text: 'Light a match' },
      { fromSceneId: cellar.id, toSceneId: heavyDoor.id, text: 'Feel along the wall' },
      { fromSceneId: litCellar.id, toSceneId: ironKey.id, text: 'Inspect the dusty table' },
      { fromSceneId: litCellar.id, toSceneId: attic.id, text: 'Climb the narrow stairs' },
      { fromSceneId: heavyDoor.id, toSceneId: corridor.id, text: 'Force the rusty handle' },
      { fromSceneId: heavyDoor.id, toSceneId: cellar.id, text: 'Step back into the center' },
      { fromSceneId: ironKey.id, toSceneId: corridor.id, text: 'Unlock the oak door' },
      { fromSceneId: ironKey.id, toSceneId: attic.id, text: 'Head up the stairs instead' },
      { fromSceneId: attic.id, toSceneId: rooftop.id, text: 'Climb out the skylight' },
      { fromSceneId: attic.id, toSceneId: litCellar.id, text: 'Go back down the stairs' },
      { fromSceneId: corridor.id, toSceneId: gardenGate.id, text: 'Follow the cold breeze' },
      { fromSceneId: corridor.id, toSceneId: heavyDoor.id, text: 'Turn back' },
    ],
  });

  await prisma.story.update({
    where: { id: story.id },
    data: { startSceneId: cellar.id, published: true },
  });

  console.log(`Seeded story "${story.title}" with 8 scenes.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
