import { z } from 'zod';
import { InputSchema, FieldType } from '../types/index.js';
import logger from './logger.js';

/**
 * Build a Zod schema from an InputSchema definition
 */
export function buildZodSchema(inputSchema: InputSchema): z.ZodObject<any, any> {
  const shape: Record<string, any> = {};

  for (const field of inputSchema.fields) {
    let fieldSchema: any;

    switch (field.type) {
      case 'string':
        fieldSchema = z.string();
        if (field.allowedValues && Array.isArray(field.allowedValues)) {
          fieldSchema = fieldSchema.refine(
            (val) => field.allowedValues!.includes(val),
            { message: `Must be one of: ${field.allowedValues.join(', ')}` }
          );
        }
        break;

      case 'number':
        fieldSchema = z.number();
        break;

      case 'boolean':
        fieldSchema = z.boolean();
        break;

      case 'date':
        fieldSchema = z.string().datetime().or(z.date());
        break;

      default:
        fieldSchema = z.any();
    }

    if (!field.required) {
      fieldSchema = fieldSchema.optional();
    }

    shape[field.name] = fieldSchema;
  }

  return z.object(shape);
}

/**
 * Validate execution data against input schema
 */
export function validateInputData(
  data: Record<string, any>,
  inputSchema: InputSchema
): { valid: boolean; errors?: Record<string, string>; data?: Record<string, any> } {
  try {
    const schema = buildZodSchema(inputSchema);
    const validatedData = schema.parse(data);

    logger.info(`Input validation successful for ${inputSchema.fields.length} fields`);

    return {
      valid: true,
      data: validatedData
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};

      for (const issue of error.issues) {
        const path = issue.path.join('.');
        errors[path] = issue.message;
      }

      logger.warn(`Input validation failed: ${JSON.stringify(errors)}`);

      return {
        valid: false,
        errors
      };
    }

    return {
      valid: false,
      errors: { general: 'Validation error' }
    };
  }
}
