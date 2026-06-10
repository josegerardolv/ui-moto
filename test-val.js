const { validateSync } = require('class-validator');
const { IsOptional, IsNumber } = require('class-validator');

class Org {
  @IsNumber()
  @IsOptional()
  id;

  constructor(id) {
    if (id !== undefined) this.id = id;
  }
}

const obj1 = new Org(); // undefined
console.log('Undefined:', validateSync(obj1));

const obj2 = new Org(null); // null
console.log('Null:', validateSync(obj2));

const obj3 = new Org('123'); // string
console.log('String:', validateSync(obj3));
