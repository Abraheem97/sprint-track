# db/migrate/20250824120000_enhance_cards.rb
class EnhanceCards < ActiveRecord::Migration[7.1]
  def change
    add_column :cards, :status, :string, default: 'todo', null: false
    add_column :cards, :priority, :string, default: 'medium', null: false
    add_column :cards, :story_points, :integer
    add_column :cards, :labels, :string, array: true, default: [] rescue nil
    add_column :cards, :slug, :string
    add_index  :cards, :slug, unique: true
  end
end
