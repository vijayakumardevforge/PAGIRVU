-- Normalize any legacy LIKE_NEW or GOOD item_condition records to USED
-- after simplifying GoodsCondition to NEW and USED only.
UPDATE goods_donation_details
SET item_condition = 'USED'
WHERE item_condition IN ('LIKE_NEW', 'GOOD');
