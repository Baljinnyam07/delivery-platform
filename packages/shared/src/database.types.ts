
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "deliveries": {
                  Row: {
                    "address": string,"address_note": string | null,"amount_due": number,"assigned_at": string | null,"cancel_reason": string | null,"cancelled_at": string | null,"code": string,"courier_id": string | null,"created_at": string,"created_by": string | null,"customer_name": string,"customer_phone": string,"delivered_at": string | null,"delivery_fee": number,"discount_amount": number,"id": string,"latitude": number | null,"longitude": number | null,"notes": string | null,"package_description": string | null,"payment_method": Database["public"]['Enums']["payment_method"] | null,"payment_status": Database["public"]['Enums']["payment_status"],"requires_prepayment": boolean,"scheduled_date": string | null,"started_at": string | null,"status": Database["public"]['Enums']["delivery_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"address_note"?: string | null,"amount_due"?: number,"assigned_at"?: string | null,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"code"?: string,"courier_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_name": string,"customer_phone": string,"delivered_at"?: string | null,"delivery_fee"?: number,"discount_amount"?: number,"id"?: string,"latitude"?: number | null,"longitude"?: number | null,"notes"?: string | null,"package_description"?: string | null,"payment_method"?: Database["public"]['Enums']["payment_method"] | null,"payment_status"?: Database["public"]['Enums']["payment_status"],"requires_prepayment"?: boolean,"scheduled_date"?: string | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["delivery_status"],"updated_at"?: string
                  }
                  Update: {
                    "address"?: string,"address_note"?: string | null,"amount_due"?: number,"assigned_at"?: string | null,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"code"?: string,"courier_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_name"?: string,"customer_phone"?: string,"delivered_at"?: string | null,"delivery_fee"?: number,"discount_amount"?: number,"id"?: string,"latitude"?: number | null,"longitude"?: number | null,"notes"?: string | null,"package_description"?: string | null,"payment_method"?: Database["public"]['Enums']["payment_method"] | null,"payment_status"?: Database["public"]['Enums']["payment_status"],"requires_prepayment"?: boolean,"scheduled_date"?: string | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["delivery_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "deliveries_courier_id_fkey"
      columns: ["courier_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "deliveries_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_assignments": {
                  Row: {
                    "courier_id": string,"delivery_id": string,"end_note": string | null,"end_reason": Database["public"]['Enums']["assignment_end"] | null,"ended_at": string | null,"ended_by": string | null,"id": string,"previous_courier_id": string | null,"start_action": Database["public"]['Enums']["assignment_start"],"start_note": string | null,"started_at": string,"started_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "courier_id": string,"delivery_id": string,"end_note"?: string | null,"end_reason"?: Database["public"]['Enums']["assignment_end"] | null,"ended_at"?: string | null,"ended_by"?: string | null,"id"?: string,"previous_courier_id"?: string | null,"start_action": Database["public"]['Enums']["assignment_start"],"start_note"?: string | null,"started_at"?: string,"started_by"?: string | null
                  }
                  Update: {
                    "courier_id"?: string,"delivery_id"?: string,"end_note"?: string | null,"end_reason"?: Database["public"]['Enums']["assignment_end"] | null,"ended_at"?: string | null,"ended_by"?: string | null,"id"?: string,"previous_courier_id"?: string | null,"start_action"?: Database["public"]['Enums']["assignment_start"],"start_note"?: string | null,"started_at"?: string,"started_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "delivery_assignments_courier_id_fkey"
      columns: ["courier_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_assignments_delivery_id_fkey"
      columns: ["delivery_id"]
isOneToOne: false
      referencedRelation: "deliveries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_assignments_ended_by_fkey"
      columns: ["ended_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_assignments_previous_courier_id_fkey"
      columns: ["previous_courier_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_assignments_started_by_fkey"
      columns: ["started_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_items": {
                  Row: {
                    "created_at": string,"delivery_id": string,"factory_id": string,"id": string,"line_total": number | null,"product_id": string,"product_name": string,"quantity": number,"unit": string,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"delivery_id": string,"factory_id": string,"id"?: string,"line_total"?: never,"product_id": string,"product_name": string,"quantity": number,"unit": string,"unit_price": number
                  }
                  Update: {
                    "created_at"?: string,"delivery_id"?: string,"factory_id"?: string,"id"?: string,"line_total"?: never,"product_id"?: string,"product_name"?: string,"quantity"?: number,"unit"?: string,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "delivery_items_delivery_id_fkey"
      columns: ["delivery_id"]
isOneToOne: false
      referencedRelation: "deliveries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_items_factory_id_fkey"
      columns: ["factory_id"]
isOneToOne: false
      referencedRelation: "factories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_status_history": {
                  Row: {
                    "changed_by": string | null,"created_at": string,"delivery_id": string,"from_status": Database["public"]['Enums']["delivery_status"] | null,"id": number,"note": string | null,"to_status": Database["public"]['Enums']["delivery_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_by"?: string | null,"created_at"?: string,"delivery_id": string,"from_status"?: Database["public"]['Enums']["delivery_status"] | null,"id"?: never,"note"?: string | null,"to_status": Database["public"]['Enums']["delivery_status"]
                  }
                  Update: {
                    "changed_by"?: string | null,"created_at"?: string,"delivery_id"?: string,"from_status"?: Database["public"]['Enums']["delivery_status"] | null,"id"?: never,"note"?: string | null,"to_status"?: Database["public"]['Enums']["delivery_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "delivery_status_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_status_history_delivery_id_fkey"
      columns: ["delivery_id"]
isOneToOne: false
      referencedRelation: "deliveries"
      referencedColumns: ["id"]
    }
                  ]
                },"expense_allocations": {
                  Row: {
                    "amount": number,"expense_id": string,"factory_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"expense_id": string,"factory_id": string
                  }
                  Update: {
                    "amount"?: number,"expense_id"?: string,"factory_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expense_allocations_expense_id_fkey"
      columns: ["expense_id"]
isOneToOne: false
      referencedRelation: "expenses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expense_allocations_factory_id_fkey"
      columns: ["factory_id"]
isOneToOne: false
      referencedRelation: "factories"
      referencedColumns: ["id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "amount": number,"created_at": string,"created_by": string | null,"description": string,"factory_id": string | null,"id": string,"spent_on": string,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by"?: string | null,"description": string,"factory_id"?: string | null,"id"?: string,"spent_on": string,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by"?: string | null,"description"?: string,"factory_id"?: string | null,"id"?: string,"spent_on"?: string,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_factory_id_fkey"
      columns: ["factory_id"]
isOneToOne: false
      referencedRelation: "factories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_voided_by_fkey"
      columns: ["voided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"factories": {
                  Row: {
                    "bank_account": string | null,"code_letter": string | null,"created_at": string,"id": string,"is_active": boolean,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_account"?: string | null,"code_letter"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name": string
                  }
                  Update: {
                    "bank_account"?: string | null,"code_letter"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notifications": {
                  Row: {
                    "body": string,"created_at": string,"delivery_id": string | null,"id": string,"push_error": string | null,"push_sent_at": string | null,"read_at": string | null,"recipient_id": string,"title": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"delivery_id"?: string | null,"id"?: string,"push_error"?: string | null,"push_sent_at"?: string | null,"read_at"?: string | null,"recipient_id": string,"title": string,"type": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"delivery_id"?: string | null,"id"?: string,"push_error"?: string | null,"push_sent_at"?: string | null,"read_at"?: string | null,"recipient_id"?: string,"title"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_delivery_id_fkey"
      columns: ["delivery_id"]
isOneToOne: false
      referencedRelation: "deliveries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_records": {
                  Row: {
                    "amount": number,"delivery_id": string,"id": string,"method": Database["public"]['Enums']["payment_method"],"note": string | null,"receipt_path": string | null,"recorded_at": string,"recorded_by": string | null,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"delivery_id": string,"id"?: string,"method": Database["public"]['Enums']["payment_method"],"note"?: string | null,"receipt_path"?: string | null,"recorded_at"?: string,"recorded_by"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"delivery_id"?: string,"id"?: string,"method"?: Database["public"]['Enums']["payment_method"],"note"?: string | null,"receipt_path"?: string | null,"recorded_at"?: string,"recorded_by"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_records_delivery_id_fkey"
      columns: ["delivery_id"]
isOneToOne: false
      referencedRelation: "deliveries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_records_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_records_voided_by_fkey"
      columns: ["voided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "created_at": string,"factory_id": string,"id": string,"is_active": boolean,"low_stock_threshold": number,"name": string,"stock": number,"unit": string,"unit_price": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"factory_id": string,"id"?: string,"is_active"?: boolean,"low_stock_threshold"?: number,"name": string,"stock"?: number,"unit"?: string,"unit_price"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"factory_id"?: string,"id"?: string,"is_active"?: boolean,"low_stock_threshold"?: number,"name"?: string,"stock"?: number,"unit"?: string,"unit_price"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_factory_id_fkey"
      columns: ["factory_id"]
isOneToOne: false
      referencedRelation: "factories"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "can_confirm_transfers": boolean,"can_create_deliveries": boolean,"created_at": string,"expo_push_token": string | null,"full_name": string,"id": string,"is_active": boolean,"phone": string | null,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "can_confirm_transfers"?: boolean,"can_create_deliveries"?: boolean,"created_at"?: string,"expo_push_token"?: string | null,"full_name": string,"id": string,"is_active"?: boolean,"phone"?: string | null,"role": Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "can_confirm_transfers"?: boolean,"can_create_deliveries"?: boolean,"created_at"?: string,"expo_push_token"?: string | null,"full_name"?: string,"id"?: string,"is_active"?: boolean,"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"stock_movements": {
                  Row: {
                    "created_at": string,"created_by": string | null,"delivery_id": string | null,"id": string,"note": string | null,"product_id": string,"quantity_change": number,"reason": Database["public"]['Enums']["stock_movement_reason"],"stock_after": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"delivery_id"?: string | null,"id"?: string,"note"?: string | null,"product_id": string,"quantity_change": number,"reason": Database["public"]['Enums']["stock_movement_reason"],"stock_after": number
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"delivery_id"?: string | null,"id"?: string,"note"?: string | null,"product_id"?: string,"quantity_change"?: number,"reason"?: Database["public"]['Enums']["stock_movement_reason"],"stock_after"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_movements_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_delivery_id_fkey"
      columns: ["delivery_id"]
isOneToOne: false
      referencedRelation: "deliveries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "adjust_stock":
{ Args: { "p_change": number,"p_note"?: string,"p_product_id": string,"p_reason"?: Database["public"]['Enums']["stock_movement_reason"] }; Returns: number
                           },
"assign_delivery":
{ Args: { "p_courier_id": string,"p_delivery_id": string }; Returns: {
              "address": string,
"address_note": string | null,
"amount_due": number,
"assigned_at": string | null,
"cancel_reason": string | null,
"cancelled_at": string | null,
"code": string,
"courier_id": string | null,
"created_at": string,
"created_by": string | null,
"customer_name": string,
"customer_phone": string,
"delivered_at": string | null,
"delivery_fee": number,
"discount_amount": number,
"id": string,
"latitude": number | null,
"longitude": number | null,
"notes": string | null,
"package_description": string | null,
"payment_method": Database["public"]['Enums']["payment_method"] | null,
"payment_status": Database["public"]['Enums']["payment_status"],
"requires_prepayment": boolean,
"scheduled_date": string | null,
"started_at": string | null,
"status": Database["public"]['Enums']["delivery_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "deliveries"
        isOneToOne: true
        isSetofReturn: false
      } },
"cancel_delivery":
{ Args: { "p_delivery_id": string,"p_reason": string }; Returns: {
              "address": string,
"address_note": string | null,
"amount_due": number,
"assigned_at": string | null,
"cancel_reason": string | null,
"cancelled_at": string | null,
"code": string,
"courier_id": string | null,
"created_at": string,
"created_by": string | null,
"customer_name": string,
"customer_phone": string,
"delivered_at": string | null,
"delivery_fee": number,
"discount_amount": number,
"id": string,
"latitude": number | null,
"longitude": number | null,
"notes": string | null,
"package_description": string | null,
"payment_method": Database["public"]['Enums']["payment_method"] | null,
"payment_status": Database["public"]['Enums']["payment_status"],
"requires_prepayment": boolean,
"scheduled_date": string | null,
"started_at": string | null,
"status": Database["public"]['Enums']["delivery_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "deliveries"
        isOneToOne: true
        isSetofReturn: false
      } },
"claim_delivery":
{ Args: { "p_delivery_id": string }; Returns: {
              "address": string,
"address_note": string | null,
"amount_due": number,
"assigned_at": string | null,
"cancel_reason": string | null,
"cancelled_at": string | null,
"code": string,
"courier_id": string | null,
"created_at": string,
"created_by": string | null,
"customer_name": string,
"customer_phone": string,
"delivered_at": string | null,
"delivery_fee": number,
"discount_amount": number,
"id": string,
"latitude": number | null,
"longitude": number | null,
"notes": string | null,
"package_description": string | null,
"payment_method": Database["public"]['Enums']["payment_method"] | null,
"payment_status": Database["public"]['Enums']["payment_status"],
"requires_prepayment": boolean,
"scheduled_date": string | null,
"started_at": string | null,
"status": Database["public"]['Enums']["delivery_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "deliveries"
        isOneToOne: true
        isSetofReturn: false
      } },
"complete_delivery":
{ Args: { "p_delivery_id": string,"p_note"?: string }; Returns: {
              "address": string,
"address_note": string | null,
"amount_due": number,
"assigned_at": string | null,
"cancel_reason": string | null,
"cancelled_at": string | null,
"code": string,
"courier_id": string | null,
"created_at": string,
"created_by": string | null,
"customer_name": string,
"customer_phone": string,
"delivered_at": string | null,
"delivery_fee": number,
"discount_amount": number,
"id": string,
"latitude": number | null,
"longitude": number | null,
"notes": string | null,
"package_description": string | null,
"payment_method": Database["public"]['Enums']["payment_method"] | null,
"payment_status": Database["public"]['Enums']["payment_status"],
"requires_prepayment": boolean,
"scheduled_date": string | null,
"started_at": string | null,
"status": Database["public"]['Enums']["delivery_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "deliveries"
        isOneToOne: true
        isSetofReturn: false
      } },
"confirm_transfer":
{ Args: { "p_delivery_id": string }; Returns: {
              "amount": number,
"delivery_id": string,
"id": string,
"method": Database["public"]['Enums']["payment_method"],
"note": string | null,
"receipt_path": string | null,
"recorded_at": string,
"recorded_by": string | null,
"void_reason": string | null,
"voided_at": string | null,
"voided_by": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "payment_records"
        isOneToOne: true
        isSetofReturn: false
      } },
"create_courier_order":
{ Args: { "p_amount"?: number,"p_delivery": Json,"p_items"?: Json }; Returns: string
                           },
"create_delivery":
{ Args: { "p_amount"?: number,"p_delivery": Json,"p_items"?: Json,"p_payment_method"?: Database["public"]['Enums']["payment_method"] }; Returns: string
                           },
"create_expense":
{ Args: { "p_amount": number,"p_description": string,"p_factory_id"?: string,"p_id": string,"p_spent_on": string }; Returns: string
                           },
"get_courier_stats":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "assigned_now": number,"avg_delivery_minutes": number,"cash_collected": number,"courier_id": string,"delivered_count": number,"full_name": string,"in_progress_now": number,"is_active": boolean,"phone": string,"transfer_collected": number
            }[]
                           },
"get_daily_report":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "cancelled": number,"cash": number,"created": number,"day": string,"delivered": number,"qpay": number,"transfer": number
            }[]
                           },
"get_dashboard_stats":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"get_delivery_bank_accounts":
{ Args: { "p_delivery_id": string }; Returns: (string)[]
                           },
"get_factory_report":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "cancelled_qty": number,"delivered_amount": number,"delivered_qty": number,"factory_id": string,"factory_name": string,"in_transit_qty": number,"product_id": string,"product_name": string,"stock": number,"unit": string,"unit_price": number
            }[]
                           },
"list_available_deliveries":
{ Args: Record<PropertyKey, never>; Returns: {
              "address": string,"address_note": string,"amount_due": number,"code": string,"created_at": string,"id": string,"latitude": number,"longitude": number,"package_description": string,"scheduled_date": string
            }[]
                           },
"list_order_products":
{ Args: Record<PropertyKey, never>; Returns: {
              "factory_id": string,"factory_name": string,"id": string,"name": string,"stock": number,"unit": string,"unit_price": number
            }[]
                           },
"list_pending_transfers":
{ Args: Record<PropertyKey, never>; Returns: {
              "address": string,"amount_due": number,"code": string,"created_at": string,"customer_name": string,"customer_phone": string,"id": string,"package_description": string
            }[]
                           },
"reassign_delivery":
{ Args: { "p_courier_id": string,"p_delivery_id": string,"p_reason": string }; Returns: {
              "address": string,
"address_note": string | null,
"amount_due": number,
"assigned_at": string | null,
"cancel_reason": string | null,
"cancelled_at": string | null,
"code": string,
"courier_id": string | null,
"created_at": string,
"created_by": string | null,
"customer_name": string,
"customer_phone": string,
"delivered_at": string | null,
"delivery_fee": number,
"discount_amount": number,
"id": string,
"latitude": number | null,
"longitude": number | null,
"notes": string | null,
"package_description": string | null,
"payment_method": Database["public"]['Enums']["payment_method"] | null,
"payment_status": Database["public"]['Enums']["payment_status"],
"requires_prepayment": boolean,
"scheduled_date": string | null,
"started_at": string | null,
"status": Database["public"]['Enums']["delivery_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "deliveries"
        isOneToOne: true
        isSetofReturn: false
      } },
"record_payment":
{ Args: { "p_amount": number,"p_delivery_id": string,"p_method": Database["public"]['Enums']["payment_method"],"p_note"?: string,"p_receipt_path"?: string }; Returns: {
              "amount": number,
"delivery_id": string,
"id": string,
"method": Database["public"]['Enums']["payment_method"],
"note": string | null,
"receipt_path": string | null,
"recorded_at": string,
"recorded_by": string | null,
"void_reason": string | null,
"voided_at": string | null,
"voided_by": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "payment_records"
        isOneToOne: true
        isSetofReturn: false
      } },
"return_delivery":
{ Args: { "p_delivery_id": string,"p_reason": string }; Returns: {
              "address": string,
"address_note": string | null,
"amount_due": number,
"assigned_at": string | null,
"cancel_reason": string | null,
"cancelled_at": string | null,
"code": string,
"courier_id": string | null,
"created_at": string,
"created_by": string | null,
"customer_name": string,
"customer_phone": string,
"delivered_at": string | null,
"delivery_fee": number,
"discount_amount": number,
"id": string,
"latitude": number | null,
"longitude": number | null,
"notes": string | null,
"package_description": string | null,
"payment_method": Database["public"]['Enums']["payment_method"] | null,
"payment_status": Database["public"]['Enums']["payment_status"],
"requires_prepayment": boolean,
"scheduled_date": string | null,
"started_at": string | null,
"status": Database["public"]['Enums']["delivery_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "deliveries"
        isOneToOne: true
        isSetofReturn: false
      } },
"set_courier_active":
{ Args: { "p_active": boolean,"p_courier_id": string }; Returns: {
              "can_confirm_transfers": boolean,
              "can_create_deliveries": boolean,
"created_at": string,
"expo_push_token": string | null,
"full_name": string,
"id": string,
"is_active": boolean,
"phone": string | null,
"role": Database["public"]['Enums']["user_role"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "profiles"
        isOneToOne: true
        isSetofReturn: false
      } },
"set_courier_confirms_transfers":
{ Args: { "p_courier_id": string,"p_on": boolean }; Returns: {
              "can_confirm_transfers": boolean,
              "can_create_deliveries": boolean,
"created_at": string,
"expo_push_token": string | null,
"full_name": string,
"id": string,
"is_active": boolean,
"phone": string | null,
"role": Database["public"]['Enums']["user_role"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "profiles"
        isOneToOne: true
        isSetofReturn: false
      } },
"start_delivery":
{ Args: { "p_delivery_id": string }; Returns: {
              "address": string,
"address_note": string | null,
"amount_due": number,
"assigned_at": string | null,
"cancel_reason": string | null,
"cancelled_at": string | null,
"code": string,
"courier_id": string | null,
"created_at": string,
"created_by": string | null,
"customer_name": string,
"customer_phone": string,
"delivered_at": string | null,
"delivery_fee": number,
"discount_amount": number,
"id": string,
"latitude": number | null,
"longitude": number | null,
"notes": string | null,
"package_description": string | null,
"payment_method": Database["public"]['Enums']["payment_method"] | null,
"payment_status": Database["public"]['Enums']["payment_status"],
"requires_prepayment": boolean,
"scheduled_date": string | null,
"started_at": string | null,
"status": Database["public"]['Enums']["delivery_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "deliveries"
        isOneToOne: true
        isSetofReturn: false
      } },
"unassign_delivery":
{ Args: { "p_delivery_id": string,"p_reason": string }; Returns: {
              "address": string,
"address_note": string | null,
"amount_due": number,
"assigned_at": string | null,
"cancel_reason": string | null,
"cancelled_at": string | null,
"code": string,
"courier_id": string | null,
"created_at": string,
"created_by": string | null,
"customer_name": string,
"customer_phone": string,
"delivered_at": string | null,
"delivery_fee": number,
"discount_amount": number,
"id": string,
"latitude": number | null,
"longitude": number | null,
"notes": string | null,
"package_description": string | null,
"payment_method": Database["public"]['Enums']["payment_method"] | null,
"payment_status": Database["public"]['Enums']["payment_status"],
"requires_prepayment": boolean,
"scheduled_date": string | null,
"started_at": string | null,
"status": Database["public"]['Enums']["delivery_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "deliveries"
        isOneToOne: true
        isSetofReturn: false
      } },
"update_delivery_items":
{ Args: { "p_amount"?: number,"p_delivery_fee"?: number,"p_delivery_id": string,"p_items": Json }; Returns: {
              "address": string,
"address_note": string | null,
"amount_due": number,
"assigned_at": string | null,
"cancel_reason": string | null,
"cancelled_at": string | null,
"code": string,
"courier_id": string | null,
"created_at": string,
"created_by": string | null,
"customer_name": string,
"customer_phone": string,
"delivered_at": string | null,
"delivery_fee": number,
"discount_amount": number,
"id": string,
"latitude": number | null,
"longitude": number | null,
"notes": string | null,
"package_description": string | null,
"payment_method": Database["public"]['Enums']["payment_method"] | null,
"payment_status": Database["public"]['Enums']["payment_status"],
"requires_prepayment": boolean,
"scheduled_date": string | null,
"started_at": string | null,
"status": Database["public"]['Enums']["delivery_status"],
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "deliveries"
        isOneToOne: true
        isSetofReturn: false
      } },
"void_expense":
{ Args: { "p_id": string }; Returns: undefined
                           },
"void_payment":
{ Args: { "p_payment_id": string,"p_reason": string }; Returns: {
              "amount": number,
"delivery_id": string,
"id": string,
"method": Database["public"]['Enums']["payment_method"],
"note": string | null,
"receipt_path": string | null,
"recorded_at": string,
"recorded_by": string | null,
"void_reason": string | null,
"voided_at": string | null,
"voided_by": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "payment_records"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            "assignment_end": "REASSIGNED"|"UNASSIGNED"|"RETURNED"|"CANCELLED"|"COMPLETED","assignment_start": "ASSIGNED"|"CLAIMED"|"REASSIGNED","delivery_status": "UNASSIGNED"|"ASSIGNED"|"IN_PROGRESS"|"DELIVERED"|"CANCELLED","payment_method": "CASH"|"BANK_TRANSFER"|"QPAY","payment_status": "PAID"|"UNPAID","stock_movement_reason": "RESTOCK"|"ADJUSTMENT"|"DELIVERY"|"CANCELLED","user_role": "ADMIN"|"COURIER"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"shop": {
          Tables: {
            "campaign_recipients": {
                  Row: {
                    "campaign_id": string,"customer_id": string,"error": string | null,"sent_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id": string,"customer_id": string,"error"?: string | null,"sent_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "campaign_id"?: string,"customer_id"?: string,"error"?: string | null,"sent_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "campaign_recipients_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_recipients_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "campaign_recipients_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "v_customer_stats"
      referencedColumns: ["id"]
    }
                  ]
                },"campaigns": {
                  Row: {
                    "body": string,"channel": Database["shop"]['Enums']["campaign_channel"],"created_at": string,"created_by": string | null,"failed_count": number,"id": string,"recipient_count": number,"segment_filter": NonNullable<Json>,"sent_at": string | null,"sent_count": number,"status": Database["shop"]['Enums']["campaign_status"],"subject": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"channel": Database["shop"]['Enums']["campaign_channel"],"created_at"?: string,"created_by"?: string | null,"failed_count"?: number,"id"?: string,"recipient_count"?: number,"segment_filter"?: NonNullable<Json>,"sent_at"?: string | null,"sent_count"?: number,"status"?: Database["shop"]['Enums']["campaign_status"],"subject"?: string | null
                  }
                  Update: {
                    "body"?: string,"channel"?: Database["shop"]['Enums']["campaign_channel"],"created_at"?: string,"created_by"?: string | null,"failed_count"?: number,"id"?: string,"recipient_count"?: number,"segment_filter"?: NonNullable<Json>,"sent_at"?: string | null,"sent_count"?: number,"status"?: Database["shop"]['Enums']["campaign_status"],"subject"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"chat_messages": {
                  Row: {
                    "content": string,"created_at": string,"customer_id": string | null,"id": number,"role": string,"session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"customer_id"?: string | null,"id"?: never,"role": string,"session_id": string
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"customer_id"?: string | null,"id"?: never,"role"?: string,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_messages_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chat_messages_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "v_customer_stats"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "created_at": string,"email": string | null,"full_name": string,"id": string,"last_login_at": string | null,"marketing_opt_in": boolean,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"last_login_at"?: string | null,"marketing_opt_in"?: boolean,"phone"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"last_login_at"?: string | null,"marketing_opt_in"?: boolean,"phone"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"order_events": {
                  Row: {
                    "created_at": string,"delivery_status": Database["public"]['Enums']["delivery_status"] | null,"id": number,"order_id": string,"payment_status": Database["public"]['Enums']["payment_status"] | null,"public_token": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"delivery_status"?: Database["public"]['Enums']["delivery_status"] | null,"id"?: never,"order_id": string,"payment_status"?: Database["public"]['Enums']["payment_status"] | null,"public_token": string,"type": string
                  }
                  Update: {
                    "created_at"?: string,"delivery_status"?: Database["public"]['Enums']["delivery_status"] | null,"id"?: never,"order_id"?: string,"payment_status"?: Database["public"]['Enums']["payment_status"] | null,"public_token"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "v_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "address_line": string,"address_note": string | null,"contact_email": string | null,"contact_name": string,"contact_phone": string,"created_at": string,"customer_id": string | null,"customer_note": string | null,"delivery_fee": number,"delivery_id": string | null,"discount_amount": number,"discount_rate": number,"district": string,"formatted_address": string | null,"gift_product_id": string | null,"id": string,"items": NonNullable<Json>,"khoroo": string,"latitude": number | null,"longitude": number | null,"paid_at": string | null,"payment_method": Database["shop"]['Enums']["pay_method"],"payment_state": Database["shop"]['Enums']["pay_state"],"place_id": string | null,"public_token": string,"qpay_invoice_id": string | null,"state": Database["shop"]['Enums']["order_state"],"subtotal": number,"total": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line": string,"address_note"?: string | null,"contact_email"?: string | null,"contact_name": string,"contact_phone": string,"created_at"?: string,"customer_id"?: string | null,"customer_note"?: string | null,"delivery_fee"?: number,"delivery_id"?: string | null,"discount_amount"?: number,"discount_rate"?: number,"district": string,"formatted_address"?: string | null,"gift_product_id"?: string | null,"id"?: string,"items": NonNullable<Json>,"khoroo": string,"latitude"?: number | null,"longitude"?: number | null,"paid_at"?: string | null,"payment_method": Database["shop"]['Enums']["pay_method"],"payment_state"?: Database["shop"]['Enums']["pay_state"],"place_id"?: string | null,"public_token"?: string,"qpay_invoice_id"?: string | null,"state"?: Database["shop"]['Enums']["order_state"],"subtotal": number,"total"?: never,"updated_at"?: string
                  }
                  Update: {
                    "address_line"?: string,"address_note"?: string | null,"contact_email"?: string | null,"contact_name"?: string,"contact_phone"?: string,"created_at"?: string,"customer_id"?: string | null,"customer_note"?: string | null,"delivery_fee"?: number,"delivery_id"?: string | null,"discount_amount"?: number,"discount_rate"?: number,"district"?: string,"formatted_address"?: string | null,"gift_product_id"?: string | null,"id"?: string,"items"?: NonNullable<Json>,"khoroo"?: string,"latitude"?: number | null,"longitude"?: number | null,"paid_at"?: string | null,"payment_method"?: Database["shop"]['Enums']["pay_method"],"payment_state"?: Database["shop"]['Enums']["pay_state"],"place_id"?: string | null,"public_token"?: string,"qpay_invoice_id"?: string | null,"state"?: Database["shop"]['Enums']["order_state"],"subtotal"?: number,"total"?: never,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "v_customer_stats"
      referencedColumns: ["id"]
    }
                  ]
                },"otp_challenges": {
                  Row: {
                    "attempts": number,"channel": Database["shop"]['Enums']["otp_channel"],"code_hash": string,"consumed_at": string | null,"created_at": string,"expires_at": string,"id": string,"target": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"channel": Database["shop"]['Enums']["otp_channel"],"code_hash": string,"consumed_at"?: string | null,"created_at"?: string,"expires_at": string,"id"?: string,"target": string
                  }
                  Update: {
                    "attempts"?: number,"channel"?: Database["shop"]['Enums']["otp_channel"],"code_hash"?: string,"consumed_at"?: string | null,"created_at"?: string,"expires_at"?: string,"id"?: string,"target"?: string
                  }
                  Relationships: [
                    
                  ]
                },"product_listings": {
                  Row: {
                    "badge": string | null,"category": string,"description": string | null,"images": (string)[],"is_gift": boolean,"is_published": boolean,"product_id": string,"slug": string,"sort": number,"subtitle": string | null,"tint": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "badge"?: string | null,"category"?: string,"description"?: string | null,"images"?: (string)[],"is_gift"?: boolean,"is_published"?: boolean,"product_id": string,"slug": string,"sort"?: number,"subtitle"?: string | null,"tint"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "badge"?: string | null,"category"?: string,"description"?: string | null,"images"?: (string)[],"is_gift"?: boolean,"is_published"?: boolean,"product_id"?: string,"slug"?: string,"sort"?: number,"subtitle"?: string | null,"tint"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"settings": {
                  Row: {
                    "key": string,"updated_at": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"updated_at"?: string,"value": NonNullable<Json>
                  }
                  Update: {
                    "key"?: string,"updated_at"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"videos": {
                  Row: {
                    "created_at": string,"external_url": string | null,"id": string,"is_published": boolean,"poster_path": string | null,"sort": number,"title": string,"video_path": string | null,"views_label": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"external_url"?: string | null,"id"?: string,"is_published"?: boolean,"poster_path"?: string | null,"sort"?: number,"title": string,"video_path"?: string | null,"views_label"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"external_url"?: string | null,"id"?: string,"is_published"?: boolean,"poster_path"?: string | null,"sort"?: number,"title"?: string,"video_path"?: string | null,"views_label"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"wheel_prizes": {
                  Row: {
                    "color": string,"id": string,"is_active": boolean,"label": string,"reward_type": string,"reward_value": string | null,"sort": number,"spin_levels": (number)[],"stock": number | null,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string,"id"?: string,"is_active"?: boolean,"label": string,"reward_type"?: string,"reward_value"?: string | null,"sort"?: number,"spin_levels"?: (number)[],"stock"?: number | null,"weight"?: number
                  }
                  Update: {
                    "color"?: string,"id"?: string,"is_active"?: boolean,"label"?: string,"reward_type"?: string,"reward_value"?: string | null,"sort"?: number,"spin_levels"?: (number)[],"stock"?: number | null,"weight"?: number
                  }
                  Relationships: [
                    
                  ]
                },"wheel_spins": {
                  Row: {
                    "customer_id": string | null,"granted_at": string,"id": string,"note": string | null,"order_id": string | null,"prize_id": string | null,"redeemed_at": string | null,"spun_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "customer_id"?: string | null,"granted_at"?: string,"id"?: string,"note"?: string | null,"order_id"?: string | null,"prize_id"?: string | null,"redeemed_at"?: string | null,"spun_at"?: string | null
                  }
                  Update: {
                    "customer_id"?: string | null,"granted_at"?: string,"id"?: string,"note"?: string | null,"order_id"?: string | null,"prize_id"?: string | null,"redeemed_at"?: string | null,"spun_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "wheel_spins_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wheel_spins_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "v_customer_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wheel_spins_order_id_fkey"
      columns: ["order_id"]
isOneToOne: true
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wheel_spins_order_id_fkey"
      columns: ["order_id"]
isOneToOne: true
      referencedRelation: "v_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wheel_spins_prize_id_fkey"
      columns: ["prize_id"]
isOneToOne: false
      referencedRelation: "wheel_prizes"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "v_customer_stats": {
                  Row: {
                    "created_at": string,"email": string | null,"full_name": string,"id": string,"last_login_at": string | null,"last_order_at": string | null,"marketing_opt_in": boolean,"order_count": number | null,"phone": string | null,"product_ids": (string)[] | null,"total_spent": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_orders": {
                  Row: {
                    "address_line": string,"address_note": string | null,"amount_due": number | null,"assigned_at": string | null,"cancelled_at": string | null,"contact_email": string | null,"contact_name": string,"contact_phone": string,"created_at": string,"customer_id": string | null,"customer_note": string | null,"delivered_at": string | null,"delivery_code": string | null,"delivery_fee": number,"delivery_id": string | null,"delivery_payment_status": Database["public"]['Enums']["payment_status"] | null,"delivery_status": Database["public"]['Enums']["delivery_status"] | null,"discount_amount": number,"discount_rate": number,"district": string,"formatted_address": string | null,"gift_product_id": string | null,"id": string,"items": NonNullable<Json>,"khoroo": string,"latitude": number | null,"longitude": number | null,"paid_at": string | null,"payment_method": Database["shop"]['Enums']["pay_method"],"payment_state": Database["shop"]['Enums']["pay_state"],"place_id": string | null,"public_token": string,"qpay_invoice_id": string | null,"started_at": string | null,"state": Database["shop"]['Enums']["order_state"],"subtotal": number,"total": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "v_customer_stats"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "draw_spin":
{ Args: { "p_spin_id": string }; Returns: {
              "label": string,"prize_id": string,"spin_id": string
            }[]
                           },
"fulfil_order":
{ Args: { "p_order_id": string }; Returns: string
                           },
"spin_wheel":
{ Args: { "p_customer_id": string }; Returns: {
              "label": string,"prize_id": string,"spin_id": string
            }[]
                           },
"spin_wheel_for_order":
{ Args: { "p_order_id": string }; Returns: {
              "label": string,"prize_id": string,"spin_id": string
            }[]
                           }
          }
          Enums: {
            "campaign_channel": "SMS"|"EMAIL","campaign_status": "DRAFT"|"QUEUED"|"SENDING"|"SENT"|"FAILED","order_state": "PENDING_PAYMENT"|"PLACED"|"CANCELLED"|"EXPIRED","otp_channel": "SMS"|"EMAIL","pay_method": "COD"|"QPAY"|"BANK_TRANSFER","pay_state": "UNPAID"|"PAID"|"REFUNDED"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "assignment_end": ["REASSIGNED", "UNASSIGNED", "RETURNED", "CANCELLED", "COMPLETED"],"assignment_start": ["ASSIGNED", "CLAIMED", "REASSIGNED"],"delivery_status": ["UNASSIGNED", "ASSIGNED", "IN_PROGRESS", "DELIVERED", "CANCELLED"],"payment_method": ["CASH", "BANK_TRANSFER", "QPAY"],"payment_status": ["PAID", "UNPAID"],"stock_movement_reason": ["RESTOCK", "ADJUSTMENT", "DELIVERY", "CANCELLED"],"user_role": ["ADMIN", "COURIER"]
          }
        },"shop": {
          Enums: {
            "campaign_channel": ["SMS", "EMAIL"],"campaign_status": ["DRAFT", "QUEUED", "SENDING", "SENT", "FAILED"],"order_state": ["PENDING_PAYMENT", "PLACED", "CANCELLED", "EXPIRED"],"otp_channel": ["SMS", "EMAIL"],"pay_method": ["COD", "QPAY", "BANK_TRANSFER"],"pay_state": ["UNPAID", "PAID", "REFUNDED"]
          }
        }
} as const
