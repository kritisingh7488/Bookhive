/**
 * Verified Public-Domain and Original Seed Data for BookHive
 * All classic works are verified in the Public Domain (published prior to 1928).
 */

export const seedUsers = [
  {
    username: 'admin_bookhive',
    email: 'admin@bookhive.com',
    passwordHash: '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', // placeholder hash for test seed
    role: 'admin',
    profile: {
      displayName: 'BookHive Administrator',
      bio: 'Platform curator, copyright compliance officer, and system administrator.',
      avatarUrl: '',
      website: 'https://bookhive.dev',
    },
  },
  {
    username: 'elena_vance',
    email: 'elena@bookhive.com',
    passwordHash: '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    role: 'author',
    profile: {
      displayName: 'Elena Vance',
      bio: 'Author of literary mysteries and atmospheric fiction. Writing original stories exclusively on BookHive.',
      avatarUrl: '',
      website: 'https://elenavance.bookhive.dev',
    },
  },
  {
    username: 'clara_reader',
    email: 'clara@bookhive.com',
    passwordHash: '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    role: 'reader',
    profile: {
      displayName: 'Clara Higgins',
      bio: 'Avid reader of 19th-century classics, gothic romances, and slow-burn mysteries.',
      avatarUrl: '',
      website: '',
    },
  },
];

export const seedBooks = [
  {
    key: 'pride_and_prejudice',
    title: 'Pride and Prejudice',
    subtitle: 'A Novel of Manners',
    authorName: 'Jane Austen',
    description:
      'Since its immediate success in 1813, Pride and Prejudice has remained one of the most popular novels in the English language. Jane Austen called this brilliant work her "own darling child" and its vivacious heroine, Elizabeth Bennet, "as delightful a creature as ever appeared in print." The romantic clash between the opinionated Elizabeth and her proud beau, Mr. Darcy, is a splendid performance of civilized sparring.',
    genres: ['Classic Literature', 'Romance', 'Satire'],
    coverImageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=600',
    sourceType: 'public_domain',
    license: 'Public Domain (First published 1813)',
    status: 'published',
    language: 'en',
    publishedAt: new Date('1813-01-28'),
    chapters: [
      {
        chapterNumber: 1,
        title: 'Chapter 1',
        content: `
          <p>It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.</p>
          <p>However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered the rightful property of some one or other of their daughters.</p>
          <p>"My dear Mr. Bennet," said his lady to him one day, "have you heard that Netherfield Park is let at last?"</p>
          <p>Mr. Bennet replied that he had not.</p>
          <p>"But it is," returned she; "for Mrs. Long has just been here, and she told me all about it."</p>
          <p>Mr. Bennet made no answer.</p>
          <p>"Do you not want to know who has taken it?" cried his wife impatiently.</p>
          <p>"You want to tell me, and I have no objection to hearing it."</p>
          <p>This was invitation enough.</p>
          <p>"Why, my dear, you must know, Mrs. Long says that Netherfield is taken by a young man of large fortune from the north of England; that he came down on Monday in a chaise and four to see the place, and was so much delighted with it, that he agreed with Mr. Morris immediately; that he is to take possession before Michaelmas, and some of his servants are to be in the house by the end of next week."</p>
        `,
      },
      {
        chapterNumber: 2,
        title: 'Chapter 2',
        content: `
          <p>Mr. Bennet was among the earliest of those who waited on Mr. Bingley. He had always intended to visit him, though to the last always assuring his wife that he should not go; and till the evening after the visit was paid she had no knowledge of it.</p>
          <p>It was then disclosed in the following manner. Observing his second daughter employed in trimming a hat, he suddenly addressed her with:</p>
          <p>"I hope Mr. Bingley will like it, Lizzy."</p>
          <p>"We are not in a way to know what Mr. Bingley likes," said her mother resentfully, "since we are not to visit."</p>
          <p>"But you forget, mamma," said Elizabeth, "that we shall meet him at the assemblies, and that Mrs. Long promised to introduce him."</p>
          <p>"I do not believe Mrs. Long will do any such thing. She has two nieces of her own. She is a selfish, hypocritical woman, and I have no opinion of her."</p>
          <p>"No more have I," said Mr. Bennet; "and I am glad to find that you do not depend on her serving you."</p>
        `,
      },
    ],
  },
  {
    key: 'frankenstein',
    title: 'Frankenstein',
    subtitle: 'or, The Modern Prometheus',
    authorName: 'Mary Wollstonecraft Shelley',
    description:
      'Few creatures of horror have seized the human imagination as powerfully as Frankenstein’s monster. Mary Shelley’s classic gothic tale explores the dark consequences of scientific overreach and humanity’s profound responsibility to the beings it brings into existence.',
    genres: ['Classic Literature', 'Gothic Horror', 'Science Fiction'],
    coverImageUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=600',
    sourceType: 'public_domain',
    license: 'Public Domain (First published 1818)',
    status: 'published',
    language: 'en',
    publishedAt: new Date('1818-01-01'),
    chapters: [
      {
        chapterNumber: 1,
        title: 'Chapter 1: Family Heritage',
        content: `
          <p>I am by birth a Genevese, and my family is one of the most distinguished of that republic. My ancestors had been for many years counsellors and syndics, and my father had filled several public situations with honour and reputation. He was respected by all who knew him for his integrity and indefatigable attention to public business.</p>
          <p>He passed his younger days perpetually occupied by the affairs of his country; a variety of circumstances had prevented his marrying early, nor was it until the decline of life that he became a husband and the father of a family.</p>
          <p>As the circumstances of his marriage illustrate his character, I cannot refrain from relating them. One of his most intimate friends was a merchant who, from a flourishing state, fell, through numerous mischances, into poverty.</p>
        `,
      },
      {
        chapterNumber: 2,
        title: 'Chapter 2: The Search for Natural Secrets',
        content: `
          <p>We were brought up together; there was not quite a year difference between our ages. I need not say that we were strangers to any species of disunion or dispute. Harmony was the soul of our companionship, and the diversity and contrast that subsisted in our characters drew us nearer together.</p>
          <p>Elizabeth was of a calmer and more concentrated disposition; but, with all my ardour, I was capable of a more intense application and was more deeply smitten with the thirst for knowledge. She busied herself with following the aerial creations of the poets; and in the majestic and wondrous scenes which surrounded our Swiss home—the sublime shapes of the mountains, the changes of the seasons, tempest and calm, the silence of winter, and the life and turbulence of our Alpine summers—she found ample scope for admiration and delight.</p>
          <p>While my companion contemplated with a serious and satisfied spirit the magnificent appearances of things, I delighted in investigating their causes.</p>
        `,
      },
    ],
  },
  {
    key: 'alices_adventures_in_wonderland',
    title: "Alice's Adventures in Wonderland",
    subtitle: 'Down the Rabbit-Hole',
    authorName: 'Lewis Carroll',
    description:
      'Alice’s Adventures in Wonderland tells the story of a young girl named Alice who falls through a rabbit hole into a subterranean fantasy world populated by peculiar, anthropomorphic creatures. The tale plays with logic, giving the story lasting popularity with adults as well as with children.',
    genres: ['Classic Literature', 'Fantasy'],
    coverImageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=600',
    sourceType: 'public_domain',
    license: 'Public Domain (First published 1865)',
    status: 'published',
    language: 'en',
    publishedAt: new Date('1865-11-26'),
    chapters: [
      {
        chapterNumber: 1,
        title: 'Chapter 1: Down the Rabbit-Hole',
        content: `
          <p>Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, "and what is the use of a book," thought Alice "without pictures or conversations?"</p>
          <p>So she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her.</p>
          <p>There was nothing so very remarkable in that; nor did Alice think it so very much out of the way to hear the Rabbit say to itself, "Oh dear! Oh dear! I shall be late!" but when the Rabbit actually took a watch out of its waistcoat-pocket, and looked at it, and then hurried on, Alice started to her feet, for it flashed across her mind that she had never before seen a rabbit with either a waistcoat-pocket, or a watch to take out of it, and burning with curiosity, she ran across the field after it, and fortunately was just in time to see it pop down a large rabbit-hole under the hedge.</p>
        `,
      },
      {
        chapterNumber: 2,
        title: 'Chapter 2: The Pool of Tears',
        content: `
          <p>"Curiouser and curiouser!" cried Alice (she was so much surprised, that for the moment she quite forgot how to speak good English); "now I’m opening out like the largest telescope that ever was! Good-bye, feet!" (for when she looked down at her feet, they seemed to be almost out of sight, they were getting so far off). "Oh, my poor little feet, I wonder who will put on your shoes and stockings for you now, dears? I’m sure I shan’t be able! I shall be a great deal too far off to trouble myself about you: you must manage the best way you can;—but I must be kind to them," thought Alice, "or perhaps they won’t walk the way I want to go! Let me see: I’ll give them a new pair of boots every Christmas."</p>
          <p>And she went on planning to herself how she would manage it. "They must go by the carrier," she thought; "and how funny it’ll seem, sending presents to one’s own feet! And how odd the directions will look!"</p>
        `,
      },
    ],
  },
];
