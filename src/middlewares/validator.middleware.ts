import {
  ValidationArguments, ValidationOptions, registerDecorator, validateSync,
} from 'class-validator';

export function IsOptionalEmail(validationOptions?: ValidationOptions) {
  // eslint-disable-next-line func-names
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isOptionalEmail',
      target: object.constructor,
      propertyName,
      constraints: [],
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          // Check if the value is optional
          const isOptional = args.object[`__classValidators__${propertyName}_0`] !== undefined;

          // If the value is optional and it's not provided, it passes validation
          if (isOptional && (value === null || value === undefined || value === '')) {
            return true;
          }

          // If the value is not optional, or it's provided, validate it as email
          return validateSync(value, { constraints: { isEmail: true } }).length === 0;
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be a valid email address`;
        },
      },
    });
  };
}
