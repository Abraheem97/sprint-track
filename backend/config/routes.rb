Rails.application.routes.draw do
  resources :boards do
    resources :lists, shallow: true do
      member { patch :move }
      resources :cards, shallow: true do
        member { patch :move }
      end
    end
    resources :messages, only: [:index, :create]
  end

  resources :cards, only: [:show, :update, :destroy] do
    resources :comments, controller: 'card_comments', only: [:index, :create]
    resources :activities, controller: 'card_activities', only: [:index]
    resources :attachments, controller: 'card_attachments', only: [:create, :destroy]
  end

  resources :comments, only: [] do
    resources :reactions, controller: 'comment_reactions', only: [:create]
    resources :attachments, controller: 'comment_attachments', only: [:create]
  end

  post 'auth/login', to: 'auth#login'
  post 'auth/signup', to: 'auth#signup'
  get  'auth/me',     to: 'auth#me'

  # ActiveStorage routes handled automatically
  mount ActionCable.server => '/cable'
end
