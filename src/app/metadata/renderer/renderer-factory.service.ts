import { Injectable } from "@angular/core";
import { LayoutNode } from "../layout-tree/layout-node.model";
import { FieldDefinition } from "../models/field-definition.model";

export type RendererType =
    | 'CONTAINER'
    | 'SECTION'
    | 'GRID'
    | 'FIELD';

export type FieldRendererType =
    | 'DISPLAY'
    | 'TEXT'
    | 'NUMBER'
    | 'DATE'
    | 'SELECT'
    | 'CHECKBOX'
    | 'TEXTAREA';


@Injectable({ providedIn: 'root' })
export class RendererFactory {
    resolve(node: LayoutNode): RendererType {
        switch (node.nodeType) {
            case 'ROOT':
            case 'TAB':
                return 'CONTAINER';
            case 'SECTION':
                return 'SECTION';
            case 'GRID':
                return 'GRID';
            case 'FIELD':
                return 'FIELD';
            default:
                throw new Error(`未対応のNodeTypeです: ${node.nodeType}`,);
        }
    }

    resolveField(field: FieldDefinition): FieldRendererType {
        if (field.readonly) {
            return 'DISPLAY';
        }

        switch (field.componentType) {
            case 'TEXT':
            case 'NUMBER':
            case 'DATE':
            case 'SELECT':
            case 'CHECKBOX':
            case 'TEXTAREA':
                return field.componentType;

            default:
                throw new Error(
                    `未対応のcomponentTypeです: `
                      + field.componentType,
                );
        }
    }
}


    