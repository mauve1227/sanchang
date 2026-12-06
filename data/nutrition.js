/* 营养分组
   不做卡路里，也不打分。只回答一个问题：这一顿，主食、蛋白、蔬菜齐不齐。
   因为「均衡」这件事里，最容易做对也最容易被忽略的就是这一条——
   一碗面加一个蛋，看着有蛋有菜，其实主食占了八成。

   分组规则：先按食材类别走，再用下面三张表修正。
   修正的必要性在于两类东西：淀粉类蔬菜其实是主食，豆制品其实是蛋白。 */

window.NUTRI = {

  groups: [
    { id: 'staple',  name: '主食', tip: '碳水，一顿的主力能量' },
    { id: 'protein', name: '蛋白', tip: '肉蛋鱼豆，饱腹和修补靠它' },
    { id: 'veg',     name: '蔬菜', tip: '纤维和维生素，也是让这顿不腻的东西' }
  ],

  /* 这些在菜市场算蔬菜，在饭桌上要当主食算：
     吃了一份土豆丝，米饭就该少盛半碗。 */
  starchy: ['potato', 'pumpkin', 'yam', 'lotus', 'corn'],

  /* 豆制品是植物蛋白，不是「菜」；牛奶芝士算蛋白不算调料 */
  proteinExtra: ['tofu', 'firmtofu', 'driedtofu', 'yuba', 'soymilk',
                 'peanut', 'milk', 'cheese'],

  /* 葱姜蒜香菜是香辛料，不参与「有没有蔬菜」的判断 */
  aroma: ['scallion', 'ginger', 'garlic', 'cilantro', 'chili', 'birdseye'],

  /* 干货里只有这几样算蔬菜 */
  dryVeg: ['fungus', 'nori', 'tremella', 'seaweed', 'pickle',
           'lotusseed', 'jujube', 'goji'],

  /* 最低要求：主食、蛋白、蔬菜各一 */
  need: ['staple', 'protein', 'veg']
};
