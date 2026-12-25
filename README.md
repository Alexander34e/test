## Результаты выполнения запроса `Query.user`

Запрос (не успел запустить написал что примерно должно получится):

```graphql
query {
  user(name: "Alice") {
    name
    accounts {
      currency
      balance
      available
      transactions { amount createdAt }
    }
    monthlyStats {
      month
      income
      expense
      count
    }
  }
}
```

### Alice

```json
{
  "data": {
    "user": {
      "name": "Alice",
      "accounts": [
        {
          "currency": "USD",
          "balance": 900,
          "available": 900,
          "transactions": [
            { "amount": 100, "createdAt": "2026-12-25T10:00:00.000Z" },
            { "amount": 1000, "createdAt": "2026-12-25T09:00:00.000Z" }
          ]
        },
        {
          "currency": "EUR",
          "balance": 500,
          "available": 500,
          "transactions": []
        }
      ],
      "monthlyStats": [
        { "month": "", "income":, "expense":, "count" }
      ]
    }
  }
}
```

### Bob

```json
{
  "data": {
    "user": {
      "name": "Bob",
      "accounts": [
        {
          "currency": "USD",
          "balance": 250,
          "available": 250,
          "transactions": [
            { "amount": 250, "createdAt": "2026-12-25T09:00:00.000Z" }
          ]
        }
      ],
      "monthlyStats": [
        { "month": "", "income": , "expense": , "count":  }
      ]
    }
  }
}
```

### Charlie

```json
{
  "data": {
    "user": {
      "name": "Charlie",
      "accounts": [
        {
          "currency": "USD",
          "balance": 0,
          "available": 0,
          "transactions": []
        }
      ],
      "monthlyStats": []
    }
  }
}
```
