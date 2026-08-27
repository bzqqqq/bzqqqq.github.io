# 预测数据文件夹

此文件夹包含欧冠预测工具使用的JSON数据文件。

## 默认预测文件

文件 `default_predictions.json` 是应用的默认预测数据，包含八强对阵信息。当应用启动时，会自动尝试加载此文件作为初始数据。

## 数据格式说明

预测数据文件包含以下结构：

```json
{
    "version": "1.0",
    "timestamp": "创建时间戳",
    "teams": [
        // 参赛队伍列表
        { "id": "team1", "name": "队伍名称", "logo": "logo图片路径" },
        // ...
    ],
    "matches": [
        // 比赛对阵信息
        {
            "id": "quarterfinal1", 
            "round": "quarterfinal", 
            "position": 1,
            "team1": { "id": "team1", "name": "队伍1", "logo": "logo1" },
            "team2": { "id": "team2", "name": "队伍2", "logo": "logo2" },
            "winner": null
        },
        // ...
    ],
    "champion": null // 冠军信息
}
```

## 使用自定义预测文件

您可以创建自己的预测数据文件，并存放在此文件夹中。使用应用中的"读取预测文件"功能可以加载自定义预测文件。

## 保存预测数据

使用应用中的"保存预测文件"按钮可以将当前预测保存到默认文件中（`default_predictions.json`）。
使用"另存为..."按钮可以使用自定义文件名保存当前预测。

## 注意事项

- 应用自动使用`data/default_predictions.json`作为默认数据源
- 修改此文件后，应用重新加载时会使用更新后的数据
- 在部署网站时，确保此文件夹及其中的文件被正确上传到服务器 