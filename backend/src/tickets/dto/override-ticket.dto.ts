import { IsIn } from 'class-validator';

const ALLOWED_CATEGORIES = ['IT', 'HR', 'Finance', 'Admin', 'Other'];
const ALLOWED_PRIORITIES = ['Low', 'Medium', 'High'];

export class OverrideCategoryDto {
  @IsIn(ALLOWED_CATEGORIES)
  category: string;
}

export class OverridePriorityDto {
  @IsIn(ALLOWED_PRIORITIES)
  priority: string;
}
