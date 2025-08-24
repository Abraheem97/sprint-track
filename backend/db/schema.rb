# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[7.2].define(version: 2025_08_24_123123) do
  create_table "active_storage_attachments", force: :cascade do |t|
    t.string "name", null: false
    t.string "record_type", null: false
    t.integer "record_id", null: false
    t.integer "blob_id", null: false
    t.datetime "created_at", null: false
    t.index ["blob_id"], name: "index_active_storage_attachments_on_blob_id"
    t.index ["record_type", "record_id", "name", "blob_id"], name: "index_asa_uniqueness", unique: true
  end

  create_table "active_storage_blobs", force: :cascade do |t|
    t.string "key", null: false
    t.string "filename", null: false
    t.string "content_type"
    t.text "metadata"
    t.string "service_name", null: false
    t.bigint "byte_size", null: false
    t.string "checksum"
    t.datetime "created_at", null: false
    t.index ["key"], name: "index_active_storage_blobs_on_key", unique: true
  end

  create_table "board_users", force: :cascade do |t|
    t.integer "user_id", null: false
    t.integer "board_id", null: false
    t.string "role"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["board_id"], name: "index_board_users_on_board_id"
    t.index ["user_id", "board_id"], name: "index_board_users_on_user_id_and_board_id", unique: true
    t.index ["user_id"], name: "index_board_users_on_user_id"
  end

  create_table "boards", force: :cascade do |t|
    t.string "title", null: false
    t.text "description"
    t.integer "creator_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["creator_id"], name: "index_boards_on_creator_id"
  end

  create_table "card_activities", force: :cascade do |t|
    t.string "action", null: false
    t.json "metadata"
    t.integer "card_id", null: false
    t.integer "user_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["card_id"], name: "index_card_activities_on_card_id"
    t.index ["user_id"], name: "index_card_activities_on_user_id"
  end

  create_table "card_comments", force: :cascade do |t|
    t.text "body", null: false
    t.integer "card_id", null: false
    t.integer "user_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "parent_id"
    t.index ["card_id"], name: "index_card_comments_on_card_id"
    t.index ["parent_id"], name: "index_card_comments_on_parent_id"
    t.index ["user_id"], name: "index_card_comments_on_user_id"
  end

  create_table "cards", force: :cascade do |t|
    t.string "title", null: false
    t.text "description"
    t.integer "list_id", null: false
    t.integer "position", default: 0, null: false
    t.datetime "due_date"
    t.string "label"
    t.integer "assignee_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "status", default: "todo", null: false
    t.string "priority", default: "medium", null: false
    t.integer "story_points"
    t.string "slug"
    t.index ["assignee_id"], name: "index_cards_on_assignee_id"
    t.index ["list_id"], name: "index_cards_on_list_id"
    t.index ["slug"], name: "index_cards_on_slug", unique: true
  end

  create_table "comment_reactions", force: :cascade do |t|
    t.string "emoji", null: false
    t.integer "card_comment_id", null: false
    t.integer "user_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["card_comment_id", "user_id", "emoji"], name: "idx_comment_reactions_unique", unique: true
    t.index ["card_comment_id"], name: "index_comment_reactions_on_card_comment_id"
    t.index ["user_id"], name: "index_comment_reactions_on_user_id"
  end

  create_table "lists", force: :cascade do |t|
    t.string "title", null: false
    t.integer "board_id", null: false
    t.integer "position", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "status"
    t.index ["board_id", "status"], name: "index_lists_on_board_id_status_unique", unique: true, where: "status IS NOT NULL"
    t.index ["board_id"], name: "index_lists_on_board_id"
  end

  create_table "messages", force: :cascade do |t|
    t.text "body", null: false
    t.integer "board_id", null: false
    t.integer "user_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["board_id"], name: "index_messages_on_board_id"
    t.index ["user_id"], name: "index_messages_on_user_id"
  end

  create_table "users", force: :cascade do |t|
    t.string "email", null: false
    t.string "password_digest", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "first_name"
    t.string "last_name"
    t.index ["email"], name: "index_users_on_email", unique: true
  end

  add_foreign_key "boards", "users", column: "creator_id"
  add_foreign_key "card_activities", "cards"
  add_foreign_key "card_activities", "users"
  add_foreign_key "card_comments", "card_comments", column: "parent_id"
  add_foreign_key "card_comments", "cards"
  add_foreign_key "card_comments", "users"
  add_foreign_key "cards", "lists"
  add_foreign_key "cards", "users", column: "assignee_id"
  add_foreign_key "comment_reactions", "card_comments"
  add_foreign_key "comment_reactions", "users"
  add_foreign_key "lists", "boards"
  add_foreign_key "messages", "boards"
  add_foreign_key "messages", "users"
end
