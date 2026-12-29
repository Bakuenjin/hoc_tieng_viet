// What was said before, for sentences of the first two chapters. Often only the word for "you" shows who is asking.
import type { Item, Reply, Voice } from './types'

const reply = (vi: string, en: string, voice: Voice, not: [string, string], why: string): Reply => ({ to: { vi, en, voice }, not, why })

const REPLIES: Record<string, Reply> = {
  // How are you?
  'Con khỏe ạ, còn bố?': reply('Chào con! Con có khỏe không?', 'Hello! How are you?', 'm', ['Cháu khỏe ạ, còn ông?', 'Bố không khỏe.'], 'You were called **con**, so you answer as **con**.'),
  'Cháu khỏe ạ, cảm ơn ông bà.': reply('Cháu có khỏe không?', 'How are you?', 'm', ['Con khỏe ạ, cảm ơn bố mẹ.', 'Em khỏe ạ, cảm ơn anh.'], 'You were called **cháu**, so you answer as **cháu**.'),
  'Em khỏe ạ, còn chị?': reply('Chào em! Em có khỏe không?', 'Hello! How are you?', 'f', ['Con khỏe ạ, còn mẹ?', 'Cháu khỏe ạ, còn cô?'], 'You were called **em**, so you answer as **em**.'),
  'Con cũng khỏe ạ.': reply('Mẹ khỏe. Còn con?', "I'm well. And you?", 'f', ['Cháu cũng khỏe ạ.', 'Mẹ có khỏe không ạ?'], 'She is well and asks back: **Còn con?** You are well too: **cũng**.'),
  'Cháu cũng khỏe ạ.': reply('Bác khỏe, cảm ơn cháu. Còn cháu?', "I'm well, thank you. And you?", 'f', ['Bác có khỏe không ạ?', 'Em cũng khỏe ạ.'], 'You were called **cháu**, and **còn cháu?** asks how you are.'),
  'Bà không khỏe.': reply('Bà có khỏe không?', 'Is Grandma well?', 'm', ['Ông không khỏe.', 'Con không khỏe ạ.'], 'The question is about **bà**.'),
  // This is my family
  'Đây là vợ em ạ.': reply('Đây là ai?', 'Who is this?', 'f', ['Em tên là Nam ạ.', 'Em khỏe ạ, cảm ơn chị.'], '**ai** asks who someone is.'),
  'Cháu tên là Tom ạ.': reply('Cháu tên là gì?', 'What is your name?', 'f', ['Đây là bố cháu ạ.', 'Cháu cũng khỏe ạ.'], '**tên là gì** asks for the name.'),
  'Em tên là Hoa ạ.': reply('Chào em! Em tên là gì?', 'Hello! What is your name?', 'm', ['Cháu tên là Hoa ạ.', 'Đây là chị gái em ạ.'], 'You were called **em**, so you answer as **em**.'),
  'Đây không phải là chú Nam.': reply('Đây có phải là chú Nam không?', 'Is this chú Nam?', 'f', ['Chú Nam không khỏe.', 'Đây không phải là cô Lan.'], 'The question is whether this **là** chú Nam.'),
  'Đây không phải là dì Hoa.': reply('Đây có phải là dì Hoa không?', 'Is this dì Hoa?', 'm', ['Dì Hoa có khỏe không?', 'Đây không phải là cậu Minh.'], 'The question is whether this **là** dì Hoa.'),
  'Đây là con gái em ạ.': reply('Đây có phải là em gái em không?', 'Is this your younger sister?', 'm', ['Em tên là Lan ạ.', 'Em gái em khỏe ạ.'], 'You say who she really is: **con gái**, your daughter.'),
  'Đây là anh trai cháu ạ.': reply('Đây có phải là bố cháu không?', 'Is this your father?', 'f', ['Bố cháu khỏe ạ.', 'Bố cháu tên là Nam ạ.'], 'You say who he really is: **anh trai**, your older brother.'),
  // Taste and hunger
  'Con đói quá!': reply('Con có đói không?', 'Are you hungry?', 'f', ['Cháu đói quá!', 'Món này ngon quá!'], 'You were called **con**, and **đói** is hungry.'),
  'Em không đói ạ.': reply('Em có đói không?', 'Are you hungry?', 'f', ['Em mời chị ăn cơm ạ.', 'Cháu không đói ạ.'], 'You were called **em**, so you answer as **em**.'),
  'Cháu no quá!': reply('Cháu ăn thêm cơm không?', 'Would you like some more rice?', 'f', ['Cháu mời bác ăn cơm ạ.', 'Cháu tên là Tom ạ.'], 'You cannot eat any more: **no**.'),
  'Em no quá!': reply('Em ăn thêm món này không?', 'Would you like more of this dish?', 'm', ['Em mời anh uống nước ạ.', 'Em tên là Hoa ạ.'], 'You cannot eat any more: **no**.'),
  'Món này ngon quá!': reply('Món này có ngon không?', 'Is this dish good?', 'f', ['Bia này ngon quá!', 'Con mời bố mẹ ăn cơm ạ.'], 'The question is about the dish: **món này**.'),
  'Bia này không ngon.': reply('Bia này có ngon không?', 'Is this beer good?', 'm', ['Cơm này không ngon.', 'Anh không đói.'], 'The question is about the beer: **bia này**.'),
  // Already or not yet
  'Con ăn cơm rồi ạ.': reply('Con ăn cơm chưa?', 'Have you eaten yet?', 'f', ['Con về nhà rồi ạ.', 'Cháu ăn cơm rồi ạ.'], 'You were called **con**, and the question is about eating: **ăn cơm**.'),
  'Cháu chưa ăn cơm ạ.': reply('Cháu ăn cơm chưa?', 'Have you eaten yet?', 'm', ['Cháu chưa về nhà ạ.', 'Con chưa ăn cơm ạ.'], 'You were called **cháu**, and the question is about eating: **ăn cơm**.'),
  'Con về nhà rồi ạ.': reply('Con về nhà chưa?', 'Are you home yet?', 'f', ['Con ăn cơm rồi ạ.', 'Con chưa ăn cơm ạ.'], '**về nhà** is to go home.'),
  'Dạ, em no rồi ạ.': reply('Em ăn thêm cơm không?', 'Would you like some more rice?', 'm', ['Dạ, em về nhà rồi ạ.', 'Dạ, em chưa nấu cơm ạ.'], 'You have had enough: **no rồi**.'),
  'Ông bà chưa đến ạ.': reply('Ông bà đến chưa?', 'Have Grandma and Grandpa arrived yet?', 'm', ['Ông bà khỏe ạ.', 'Ông bà chưa ăn cơm ạ.'], '**đến** is to arrive.'),
  'Cậu Minh đến rồi ạ.': reply('Cậu Minh đến chưa?', 'Has uncle Minh arrived yet?', 'f', ['Cậu Minh ăn cơm rồi ạ.', 'Dì Hoa đến rồi ạ.'], 'The question is whether **cậu Minh** has arrived.'),
  'Anh Nam chưa đến ạ.': reply('Anh Nam đến chưa?', 'Has Nam arrived yet?', 'f', ['Anh Nam chưa nấu cơm ạ.', 'Chị Lan chưa đến ạ.'], 'The question is whether **anh Nam** has arrived.'),
}

export const withReplies = (items: Item[]): Item[] => items.map((i) => (REPLIES[i.vi] ? { ...i, reply: REPLIES[i.vi] } : i))
export const REPLIED = Object.keys(REPLIES)
